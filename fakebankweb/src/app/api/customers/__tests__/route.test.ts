import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GET as searchGET } from '../search/route';
import { GET as profileGET } from '../[id]/route';
import { getCustomerService } from '@services/CustomerService';
import { NextRequest } from 'next/server';

vi.mock('@services/CustomerService');

describe('/api/customers', () => {
  let mockCustomerService: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockCustomerService = {
      searchCustomers: vi.fn(),
      searchByAccountNumber: vi.fn(),
      searchByCreditCard: vi.fn(),
      getCustomerProfile: vi.fn(),
    };
    (getCustomerService as any).mockReturnValue(mockCustomerService);
  });

  describe('GET /api/customers/search', () => {
    it('should search customers by name [REQ-002]', async () => {
      const mockResults = {
        data: [
          {
            id: 'cust-123',
            firstName: 'John',
            lastName: 'Doe',
            email: 'john@example.com',
          },
        ],
        total: 1,
      };

      mockCustomerService.searchCustomers.mockResolvedValue(mockResults);

      const request = new NextRequest(
        'http://localhost:3000/api/customers/search?query=John&type=name',
      );

      const response = await searchGET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockResults);
      expect(mockCustomerService.searchCustomers).toHaveBeenCalledWith({
        query: 'John',
        type: 'name',
      });
    });

    it('should search by account number [REQ-002]', async () => {
      const mockResult = {
        account: {
          accountNumber: '1234567890',
          balance: 1000,
        },
        consumer: {
          firstName: 'John',
          lastName: 'Doe',
        },
      };

      mockCustomerService.searchByAccountNumber.mockResolvedValue(mockResult);

      const request = new NextRequest(
        'http://localhost:3000/api/customers/search?accountNumber=1234567890&type=account',
      );

      const response = await searchGET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockResult);
    });

    it('should search by credit card [REQ-002]', async () => {
      const mockResult = {
        account: {
          accountNumber: '************1111',
          creditLimit: 5000,
        },
        consumer: {
          firstName: 'John',
          lastName: 'Doe',
        },
      };

      mockCustomerService.searchByCreditCard.mockResolvedValue(mockResult);

      const request = new NextRequest(
        'http://localhost:3000/api/customers/search?cardNumber=4111111111111111&type=creditcard',
      );

      const response = await searchGET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockResult);
    });

    it('should validate search parameters', async () => {
      const request = new NextRequest('http://localhost:3000/api/customers/search');

      const response = await searchGET(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Missing search parameters');
    });

    it('should handle service errors [REQ-013]', async () => {
      mockCustomerService.searchCustomers.mockRejectedValue(
        new Error('Service unavailable'),
      );

      const request = new NextRequest(
        'http://localhost:3000/api/customers/search?query=test',
      );

      const response = await searchGET(request);

      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error).toBe('Service unavailable');
    });
  });

  describe('GET /api/customers/:id', () => {
    it('should retrieve customer profile [REQ-003]', async () => {
      const mockProfile = {
        consumer: {
          id: 'cust-123',
          firstName: 'John',
          lastName: 'Doe',
        },
        accounts: [
          {
            accountNumber: '1234567890',
            balance: 1000,
          },
        ],
        creditRating: {
          score: 750,
          rating: 'EXCELLENT',
        },
        riskAssessments: [],
        recentApplications: [],
      };

      mockCustomerService.getCustomerProfile.mockResolvedValue(mockProfile);

      const request = new NextRequest('http://localhost:3000/api/customers/cust-123');

      const response = await profileGET(request, { params: { id: 'cust-123' } });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockProfile);
      expect(mockCustomerService.getCustomerProfile).toHaveBeenCalledWith('cust-123');
    });

    it('should handle customer not found', async () => {
      mockCustomerService.getCustomerProfile.mockRejectedValue(
        new Error('Customer not found'),
      );

      const request = new NextRequest('http://localhost:3000/api/customers/invalid-id');

      const response = await profileGET(request, { params: { id: 'invalid-id' } });

      expect(response.status).toBe(404);
      const data = await response.json();
      expect(data.error).toBe('Customer not found');
    });

    it('should require authentication [REQ-001]', async () => {
      const request = new NextRequest('http://localhost:3000/api/customers/cust-123');
      // No auth header

      const response = await profileGET(request, { params: { id: 'cust-123' } });

      expect(response.status).toBe(401);
    });
  });
});