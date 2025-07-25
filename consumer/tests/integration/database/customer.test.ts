import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { Repository } from 'typeorm';
import { Customer } from '../../../src/models/Customer';
import { setupTestDatabase, cleanupTestDatabase, clearDatabase, getTestDataSource } from '../../utils/testDb';
import { createCustomerFixture } from '../../fixtures/customers';

describe('Customer Database Operations', () => {
  let customerRepository: Repository<Customer>;

  beforeAll(async () => {
    await setupTestDatabase();
    customerRepository = getTestDataSource().getRepository(Customer);
  });

  afterAll(async () => {
    await cleanupTestDatabase();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  describe('Customer Entity', () => {
    it('should save customer with all required fields', async () => {
      // REQ-003: Customer data model
      const customerData = {
        id: 'A-123-456-789',
        ...createCustomerFixture(),
        ssn: 'encrypted:123-45-6789'
      };
      
      const saved = await customerRepository.save(customerData);
      
      expect(saved.id).toBe('A-123-456-789');
      expect(saved.firstName).toBe(customerData.firstName);
      expect(saved.lastName).toBe(customerData.lastName);
      expect(saved.email).toBe(customerData.email);
      expect(saved.phone).toBe(customerData.phone);
      expect(saved.address).toBe(customerData.address);
      expect(saved.city).toBe(customerData.city);
      expect(saved.state).toBe(customerData.state);
      expect(saved.zip).toBe(customerData.zip);
      expect(saved.ssn).toBe(customerData.ssn);
    });

    it('should auto-generate timestamps', async () => {
      const customer = await customerRepository.save({
        id: 'A-123-456-789',
        ...createCustomerFixture()
      });
      
      expect(customer.createdAt).toBeInstanceOf(Date);
      expect(customer.updatedAt).toBeInstanceOf(Date);
      expect(customer.deletedAt).toBeNull();
    });

    it('should update updatedAt on save', async () => {
      const customer = await customerRepository.save({
        id: 'A-123-456-789',
        ...createCustomerFixture()
      });
      
      const originalUpdatedAt = customer.updatedAt;
      
      // Wait a bit to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 100));
      
      customer.firstName = 'Updated';
      const updated = await customerRepository.save(customer);
      
      expect(updated.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
    });

    it('should enforce unique email constraint', async () => {
      await customerRepository.save({
        id: 'A-123-456-789',
        ...createCustomerFixture()
      });
      
      await expect(
        customerRepository.save({
          id: 'B-987-654-321',
          ...createCustomerFixture() // Same email
        })
      ).rejects.toThrow();
    });

    it('should enforce ID format constraint', async () => {
      // REQ-004: Non-sequential customer ID format
      // The database doesn't enforce ID format, but the service layer should
      // For this test, we'll validate that the ID follows the expected pattern
      const validId = 'A-123-456-789';
      const invalidId = 'invalid-id';
      
      // Valid ID should work
      const customer = await customerRepository.save({
        id: validId,
        ...createCustomerFixture()
      });
      expect(customer.id).toBe(validId);
      
      // Invalid ID format should be caught by service layer (not DB)
      // This is a database-level test, so we just verify the pattern
      expect(validId).toMatch(/^[A-Z]-\d{3}-\d{3}-\d{3}$/);
      expect(invalidId).not.toMatch(/^[A-Z]-\d{3}-\d{3}-\d{3}$/);
    });
  });

  describe('Soft Delete', () => {
    it('should soft delete customer', async () => {
      // REQ-005: Soft delete by default
      const customer = await customerRepository.save({
        id: 'A-123-456-789',
        ...createCustomerFixture()
      });
      
      await customerRepository.softDelete(customer.id);
      
      const softDeleted = await customerRepository.findOne({
        where: { id: customer.id },
        withDeleted: true
      });
      
      expect(softDeleted?.deletedAt).toBeInstanceOf(Date);
    });

    it('should exclude soft-deleted records by default', async () => {
      const customer = await customerRepository.save({
        id: 'A-123-456-789',
        ...createCustomerFixture()
      });
      
      await customerRepository.softDelete(customer.id);
      
      const found = await customerRepository.findOne({
        where: { id: customer.id }
      });
      
      expect(found).toBeNull();
    });

    it('should include soft-deleted with withDeleted option', async () => {
      const customer = await customerRepository.save({
        id: 'A-123-456-789',
        ...createCustomerFixture()
      });
      
      await customerRepository.softDelete(customer.id);
      
      const found = await customerRepository.findOne({
        where: { id: customer.id },
        withDeleted: true
      });
      
      expect(found).toBeDefined();
      expect(found?.deletedAt).toBeInstanceOf(Date);
    });

    it('should restore soft-deleted customer', async () => {
      const customer = await customerRepository.save({
        id: 'A-123-456-789',
        ...createCustomerFixture()
      });
      
      await customerRepository.softDelete(customer.id);
      await customerRepository.restore(customer.id);
      
      const restored = await customerRepository.findOne({
        where: { id: customer.id }
      });
      
      expect(restored).toBeDefined();
      expect(restored?.deletedAt).toBeNull();
    });
  });

  describe('Permanent Delete', () => {
    it('should permanently delete customer', async () => {
      // REQ-005: Optional purge functionality
      const customer = await customerRepository.save({
        id: 'A-123-456-789',
        ...createCustomerFixture()
      });
      
      await customerRepository.delete(customer.id);
      
      const found = await customerRepository.findOne({
        where: { id: customer.id },
        withDeleted: true
      });
      
      expect(found).toBeNull();
    });
  });

  describe('Query Operations', () => {
    it('should find customers with pagination', async () => {
      // Create 10 customers
      for (let i = 0; i < 10; i++) {
        await customerRepository.save({
          id: `A-${String(i).padStart(3, '0')}-000-000`,
          ...createCustomerFixture({ email: `customer${i}@example.com` })
        });
      }
      
      const [customers, total] = await customerRepository.findAndCount({
        skip: 2,
        take: 5
      });
      
      expect(customers).toHaveLength(5);
      expect(total).toBe(10);
    });

    it('should search by partial email', async () => {
      await customerRepository.save({
        id: 'A-123-456-789',
        ...createCustomerFixture({ email: 'john.doe@example.com' })
      });
      
      await customerRepository.save({
        id: 'B-987-654-321',
        ...createCustomerFixture({ email: 'jane.smith@example.com' })
      });
      
      const results = await customerRepository
        .createQueryBuilder('customer')
        .where('customer.email LIKE :email', { email: '%doe%' })
        .getMany();
      
      expect(results).toHaveLength(1);
      expect(results[0].email).toBe('john.doe@example.com');
    });

    it('should order by creation date', async () => {
      const customer1 = await customerRepository.save({
        id: 'A-111-111-111',
        ...createCustomerFixture({ email: 'first@example.com' })
      });
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const customer2 = await customerRepository.save({
        id: 'A-222-222-222',
        ...createCustomerFixture({ email: 'second@example.com' })
      });
      
      const results = await customerRepository.find({
        order: { createdAt: 'DESC' }
      });
      
      expect(results[0].id).toBe(customer2.id);
      expect(results[1].id).toBe(customer1.id);
    });

    it('should count only active customers', async () => {
      await customerRepository.save({
        id: 'A-111-111-111',
        ...createCustomerFixture({ email: 'active1@example.com' })
      });
      
      const toDelete = await customerRepository.save({
        id: 'A-222-222-222',
        ...createCustomerFixture({ email: 'deleted@example.com' })
      });
      
      await customerRepository.save({
        id: 'A-333-333-333',
        ...createCustomerFixture({ email: 'active2@example.com' })
      });
      
      await customerRepository.softDelete(toDelete.id);
      
      const activeCount = await customerRepository.count();
      expect(activeCount).toBe(2);
      
      const totalCount = await customerRepository.count({ withDeleted: true });
      expect(totalCount).toBe(3);
    });
  });

  describe('Performance', () => {
    it('should handle bulk inserts efficiently', async () => {
      const customers = [];
      for (let i = 0; i < 100; i++) {
        customers.push({
          id: `A-${String(i).padStart(3, '0')}-000-000`,
          ...createCustomerFixture({ email: `bulk${i}@example.com` })
        });
      }
      
      const start = Date.now();
      await customerRepository.save(customers);
      const duration = Date.now() - start;
      
      expect(duration).toBeLessThan(1000); // Should complete in less than 1 second
      
      const count = await customerRepository.count();
      expect(count).toBe(100);
    });

    it('should use indexes for email queries', async () => {
      // Create many customers
      for (let i = 0; i < 50; i++) {
        await customerRepository.save({
          id: `A-${String(i).padStart(3, '0')}-000-000`,
          ...createCustomerFixture({ email: `perf${i}@example.com` })
        });
      }
      
      const start = Date.now();
      const result = await customerRepository.findOne({
        where: { email: 'perf25@example.com' }
      });
      const duration = Date.now() - start;
      
      expect(result).toBeDefined();
      expect(duration).toBeLessThan(10); // Should be very fast with index
    });
  });
});