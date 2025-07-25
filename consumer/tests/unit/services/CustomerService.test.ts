import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Repository } from 'typeorm';
import { CustomerService } from '../../../src/services/CustomerService';
import { Customer } from '../../../src/models/Customer';
import { createCustomerFixture, customerFixture, deletedCustomerFixture } from '../../fixtures/customers';
import { ValidationError, NotFoundError } from '../../../src/utils/errors';
import type { UpdateCustomerDto } from '../../../src/types';

describe('CustomerService', () => {
  let service: CustomerService;
  let mockRepository: Partial<Repository<Customer>>;

  beforeEach(() => {
    mockRepository = {
      save: vi.fn(),
      findOne: vi.fn(),
      find: vi.fn(),
      findAndCount: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      softDelete: vi.fn(),
      delete: vi.fn(),
      createQueryBuilder: vi.fn(() => ({
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        take: vi.fn().mockReturnThis(),
        getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
      })),
    };
    
    service = new CustomerService(mockRepository as Repository<Customer>);
  });

  describe('create', () => {
    it('should create a new customer with generated ID', async () => {
      // REQ-001: RESTful JSON API, REQ-003: Customer data model
      const dto = createCustomerFixture();
      const savedCustomer = { ...customerFixture, ...dto };
      
      vi.mocked(mockRepository.save!).mockResolvedValue(savedCustomer);
      
      const result = await service.create(dto);
      
      expect(result.id).toMatch(/^[A-Z]-\d{3}-\d{3}-\d{3}$/);
      expect(result.firstName).toBe(dto.firstName);
      expect(result.email).toBe(dto.email);
      expect(result.ssn).toBe('XXX-XX-6789'); // Masked SSN
    });

    it('should encrypt SSN before saving', async () => {
      const dto = createCustomerFixture();
      const savedCustomer = { ...customerFixture, ...dto };
      
      vi.mocked(mockRepository.save!).mockResolvedValue(savedCustomer);
      
      await service.create(dto);
      
      const saveCall = vi.mocked(mockRepository.save!).mock.calls[0][0];
      expect(saveCall.ssn).not.toBe(dto.ssn);
      expect(saveCall.ssn).not.toContain('123-45-6789'); // Should be encrypted
    });

    it('should validate required fields', async () => {
      const invalidDto = { ...createCustomerFixture(), email: '' };
      
      await expect(service.create(invalidDto)).rejects.toThrow(ValidationError);
    });

    it('should validate email format', async () => {
      const invalidDto = { ...createCustomerFixture(), email: 'invalid-email' };
      
      await expect(service.create(invalidDto)).rejects.toThrow(ValidationError);
    });

    it('should validate SSN format', async () => {
      const invalidDto = { ...createCustomerFixture(), ssn: '123456789' };
      
      await expect(service.create(invalidDto)).rejects.toThrow(ValidationError);
    });

    it('should validate state is 2 characters', async () => {
      const invalidDto = { ...createCustomerFixture(), state: 'California' };
      
      await expect(service.create(invalidDto)).rejects.toThrow(ValidationError);
    });
  });

  describe('findById', () => {
    it('should find customer by ID', async () => {
      vi.mocked(mockRepository.findOne!).mockResolvedValue(customerFixture);
      
      const result = await service.findById('A-123-456-789');
      
      expect(result).toEqual(customerFixture);
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'A-123-456-789' }
      });
    });

    it('should return null for non-existent customer', async () => {
      vi.mocked(mockRepository.findOne!).mockResolvedValue(null);
      
      const result = await service.findById('Z-999-999-999');
      
      expect(result).toBeNull();
    });

    it('should mask SSN in returned customer', async () => {
      // First create a customer to get a properly encrypted SSN
      const dto = createCustomerFixture();
      const savedCustomer = { ...customerFixture, ...dto };
      vi.mocked(mockRepository.save!).mockResolvedValue(savedCustomer);
      
      // Create the customer to encrypt the SSN
      await service.create(dto);
      const encryptedSsn = vi.mocked(mockRepository.save!).mock.calls[0][0].ssn;
      
      // Now test findById with the encrypted SSN
      const customer = { ...customerFixture, ssn: encryptedSsn };
      vi.mocked(mockRepository.findOne!).mockResolvedValue(customer);
      
      const result = await service.findById('A-123-456-789');
      
      expect(result?.ssn).toBe('XXX-XX-6789');
    });
  });

  describe('findAll', () => {
    it('should return paginated customers', async () => {
      // REQ-008: Maximum 100 records per search query
      const customers = [customerFixture];
      vi.mocked(mockRepository.findAndCount!).mockResolvedValue([customers, 1]);
      
      const result = await service.findAll(10, 0);
      
      expect(result).toEqual({
        data: customers,
        total: 1,
        limit: 10,
        offset: 0
      });
    });

    it('should enforce maximum limit of 100', async () => {
      vi.mocked(mockRepository.findAndCount!).mockResolvedValue([[], 0]);
      
      await service.findAll(200, 0);
      
      expect(mockRepository.findAndCount).toHaveBeenCalledWith({
        skip: 0,
        take: 100
      });
    });

    it('should exclude soft-deleted customers by default', async () => {
      // REQ-005: Soft delete by default
      vi.mocked(mockRepository.findAndCount!).mockResolvedValue([[], 0]);
      
      await service.findAll(10, 0);
      
      // TypeORM handles soft delete filtering automatically
      expect(mockRepository.findAndCount).toHaveBeenCalledWith({
        skip: 0,
        take: 10
      });
    });
  });

  describe('update', () => {
    it('should update existing customer', async () => {
      const updateDto: UpdateCustomerDto = { firstName: 'Jane' };
      const updatedCustomer = { ...customerFixture, firstName: 'Jane' };
      
      vi.mocked(mockRepository.findOne!).mockResolvedValue(customerFixture);
      vi.mocked(mockRepository.save!).mockResolvedValue(updatedCustomer);
      
      const result = await service.update('A-123-456-789', updateDto);
      
      expect(result.firstName).toBe('Jane');
    });

    it('should throw NotFoundError for non-existent customer', async () => {
      vi.mocked(mockRepository.findOne!).mockResolvedValue(null);
      
      await expect(service.update('Z-999-999-999', {})).rejects.toThrow(NotFoundError);
    });

    it('should validate updated fields', async () => {
      vi.mocked(mockRepository.findOne!).mockResolvedValue(customerFixture);
      
      await expect(service.update('A-123-456-789', { email: 'invalid' }))
        .rejects.toThrow(ValidationError);
    });
  });

  describe('softDelete', () => {
    it('should soft delete customer', async () => {
      // REQ-005: Soft delete by default
      vi.mocked(mockRepository.findOne!).mockResolvedValue(customerFixture);
      
      await service.softDelete('A-123-456-789');
      
      expect(mockRepository.softDelete).toHaveBeenCalledWith('A-123-456-789');
    });

    it('should throw NotFoundError for non-existent customer', async () => {
      vi.mocked(mockRepository.findOne!).mockResolvedValue(null);
      
      await expect(service.softDelete('Z-999-999-999')).rejects.toThrow(NotFoundError);
    });
  });

  describe('purge', () => {
    it('should permanently delete customer', async () => {
      // REQ-005: Optional purge functionality
      vi.mocked(mockRepository.findOne!).mockResolvedValue(deletedCustomerFixture);
      
      await service.purge('B-987-654-321');
      
      expect(mockRepository.delete).toHaveBeenCalledWith('B-987-654-321');
    });

    it('should only purge soft-deleted customers', async () => {
      vi.mocked(mockRepository.findOne!).mockResolvedValue(customerFixture);
      
      await expect(service.purge('A-123-456-789')).rejects.toThrow(ValidationError);
    });
  });

  describe('search', () => {
    it('should search by SSN', async () => {
      // REQ-006: SSN search via POST endpoint only
      const queryBuilder = mockRepository.createQueryBuilder!();
      const mockGetManyAndCount = vi.fn().mockResolvedValue([[customerFixture], 1]);
      (queryBuilder as any).getManyAndCount = mockGetManyAndCount;
      
      const result = await service.search({ ssn: '123-45-6789', limit: 10 });
      
      expect(result.data).toHaveLength(1);
      expect(queryBuilder.where).toHaveBeenCalled();
    });

    it('should search by email', async () => {
      const queryBuilder = mockRepository.createQueryBuilder!();
      const mockGetManyAndCount = vi.fn().mockResolvedValue([[customerFixture], 1]);
      (queryBuilder as any).getManyAndCount = mockGetManyAndCount;
      
      const result = await service.search({ email: 'john.doe@example.com' });
      
      expect(result.data).toHaveLength(1);
    });

    it('should enforce maximum 100 results', async () => {
      // REQ-008: Maximum 100 records per search query
      const queryBuilder = mockRepository.createQueryBuilder!();
      const mockGetManyAndCount = vi.fn().mockResolvedValue([[], 0]);
      (queryBuilder as any).getManyAndCount = mockGetManyAndCount;
      
      await service.search({ email: 'test@example.com', limit: 200 });
      
      expect(queryBuilder.take).toHaveBeenCalledWith(100);
    });

    it('should throw error for broad queries without criteria', async () => {
      await expect(service.search({})).rejects.toThrow(ValidationError);
    });
  });

  describe('generateSeedData', () => {
    it('should generate specified number of customers', async () => {
      // REQ-015: Seed data generation on startup
      await service.generateSeedData(10);
      
      expect(mockRepository.save).toHaveBeenCalledTimes(10);
    });

    it('should generate unique customer data', async () => {
      await service.generateSeedData(5);
      
      const savedCustomers = vi.mocked(mockRepository.save!).mock.calls.map(call => call[0]);
      const emails = savedCustomers.map(c => c.email);
      const uniqueEmails = new Set(emails);
      
      expect(uniqueEmails.size).toBe(5);
    });
  });
});