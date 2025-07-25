import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CreditRatingClient, CreditRatingClientConfig } from '@client/CreditRatingClient';
import { SearchResult, CreditReport, AccountType, AccountStatus, InquiryType, PaymentStatus } from '@types';

// Mock fetch globally
global.fetch = vi.fn();

describe('CreditRatingClient', () => {
  let client: CreditRatingClient;
  let mockConfig: CreditRatingClientConfig;
  let mockGetAuthToken: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockGetAuthToken = vi.fn().mockResolvedValue('test-auth-token');
    
    mockConfig = {
      baseUrl: 'http://localhost:3003',
      getAuthToken: mockGetAuthToken
    };

    client = new CreditRatingClient(mockConfig);
  });

  describe('Constructor', () => {
    it('should create client with config', () => {
      // REQ-021: Provide TypeScript client library following security service patterns
      expect(client).toBeDefined();
      expect(client).toBeInstanceOf(CreditRatingClient);
    });
  });

  describe('searchConsumers', () => {
    it('should search by first name only', async () => {
      // REQ-022: Client methods: searchConsumers(firstName?, lastName?)
      const mockResults: SearchResult[] = [
        { fullName: 'John Doe', ssn: 'XXX-XX-1234' },
        { fullName: 'John Smith', ssn: 'XXX-XX-5678' }
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: mockResults })
      });

      const results = await client.searchConsumers('John');

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3003/api/v1/search',
        {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer test-auth-token',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ firstName: 'John', lastName: undefined })
        }
      );
      expect(results).toEqual(mockResults);
    });

    it('should search by last name only', async () => {
      // REQ-022: Client method signatures
      const mockResults: SearchResult[] = [
        { fullName: 'Jane Doe', ssn: 'XXX-XX-9999' }
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: mockResults })
      });

      const results = await client.searchConsumers(undefined, 'Doe');

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3003/api/v1/search',
        expect.objectContaining({
          body: JSON.stringify({ firstName: undefined, lastName: 'Doe' })
        })
      );
      expect(results).toEqual(mockResults);
    });

    it('should search by full name', async () => {
      const mockResults: SearchResult[] = [
        { fullName: 'Jane Smith', ssn: 'XXX-XX-0000' }
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: mockResults })
      });

      const results = await client.searchConsumers('Jane', 'Smith');

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3003/api/v1/search',
        expect.objectContaining({
          body: JSON.stringify({ firstName: 'Jane', lastName: 'Smith' })
        })
      );
      expect(results).toEqual(mockResults);
    });

    it('should handle authentication token', async () => {
      // REQ-023: Client must handle authentication token passing in request headers
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: [] })
      });

      await client.searchConsumers('Test');

      expect(mockGetAuthToken).toHaveBeenCalled();
      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-auth-token'
          })
        })
      );
    });

    it('should handle errors properly', async () => {
      // REQ-024: Client must use async/await patterns with proper error handling
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: { message: 'Invalid search parameters' } })
      });

      await expect(client.searchConsumers('', ''))
        .rejects.toThrow('Invalid search parameters');
    });

    it('should handle network errors', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

      await expect(client.searchConsumers('John'))
        .rejects.toThrow('Network error');
    });

    it('should handle empty results', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: [] })
      });

      const results = await client.searchConsumers('NonExistent');

      expect(results).toEqual([]);
    });
  });

  describe('pullSoftReport', () => {
    it('should pull soft credit report', async () => {
      // REQ-022: Client methods: pullSoftReport(ssn)
      const mockReport: CreditReport = {
        consumer: {
          ssn: '123-45-6789',
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: new Date('1980-01-01'),
          currentAddress: {
            street: '123 Main St',
            city: 'Anytown',
            state: 'CA',
            zipCode: '12345'
          }
        },
        creditScore: 700,
        currentAccounts: [{
          accountNumber: 'CC1234',
          type: AccountType.CREDIT_CARD,
          creditor: 'Test Bank',
          status: AccountStatus.OPEN,
          balance: 2500,
          creditLimit: 10000,
          monthlyPayment: 125,
          openDate: new Date('2020-01-01')
        }],
        publicRecords: []
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockReport
      });

      const report = await client.pullSoftReport('123-45-6789');

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3003/api/v1/credit-report/soft',
        {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer test-auth-token',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ ssn: '123-45-6789' })
        }
      );
      expect(report).toEqual(mockReport);
    });

    it('should use async/await pattern', async () => {
      // REQ-024: Client must use async/await patterns
      const promise = client.pullSoftReport('123-45-6789');
      expect(promise).toBeInstanceOf(Promise);

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({})
      });

      await promise; // Should not throw
    });

    it('should handle authentication errors', async () => {
      // REQ-023: Authentication handling
      mockGetAuthToken.mockRejectedValueOnce(new Error('Auth failed'));

      await expect(client.pullSoftReport('123-45-6789'))
        .rejects.toThrow('Auth failed');
    });

    it('should handle 404 errors', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ error: { message: 'Consumer not found' } })
      });

      await expect(client.pullSoftReport('999-99-9999'))
        .rejects.toThrow('Consumer not found');
    });
  });

  describe('pullHardReport', () => {
    it('should pull hard credit report', async () => {
      // REQ-022: Client methods: pullHardReport(ssn)
      const mockReport: CreditReport = {
        consumer: {
          ssn: '123-45-6789',
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: new Date('1980-01-01'),
          currentAddress: {
            street: '123 Main St',
            city: 'Anytown',
            state: 'CA',
            zipCode: '12345'
          }
        },
        creditScore: 700,
        currentAccounts: [{
          accountNumber: 'CC1234',
          type: AccountType.CREDIT_CARD,
          creditor: 'Test Bank',
          status: AccountStatus.OPEN,
          balance: 2500,
          creditLimit: 10000,
          monthlyPayment: 125,
          openDate: new Date('2020-01-01'),
          paymentHistory: [
            { date: new Date('2023-12-01'), status: PaymentStatus.CURRENT }
          ]
        }],
        closedAccounts: [{
          accountNumber: 'AUTO123',
          type: AccountType.AUTO_LOAN,
          creditor: 'Auto Finance',
          status: AccountStatus.CLOSED,
          balance: 0,
          creditLimit: 25000,
          openDate: new Date('2018-01-01'),
          closeDate: new Date('2023-01-01')
        }],
        publicRecords: [],
        inquiries: [{
          creditor: 'FakeBank',
          type: InquiryType.HARD,
          date: new Date(),
          purpose: 'hard pull'
        }],
        employment: [{
          employer: 'Test Corp',
          position: 'Manager',
          startDate: new Date('2020-01-01'),
          annualIncome: 75000
        }]
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockReport
      });

      const report = await client.pullHardReport('123-45-6789');

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3003/api/v1/credit-report/hard',
        {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer test-auth-token',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ ssn: '123-45-6789' })
        }
      );
      expect(report.closedAccounts).toBeDefined();
      expect(report.inquiries).toBeDefined();
      expect(report.employment).toBeDefined();
    });

    it('should handle token refresh', async () => {
      // First call returns expired token
      mockGetAuthToken
        .mockResolvedValueOnce('expired-token')
        .mockResolvedValueOnce('new-token');

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: false,
          status: 401,
          json: async () => ({ error: { message: 'Token expired' } })
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({})
        });

      // Client should handle this gracefully or throw appropriate error
      await expect(client.pullHardReport('123-45-6789'))
        .rejects.toThrow('Token expired');
    });
  });

  describe('checkHealth', () => {
    it('should check service health', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'healthy',
          service: 'credit-rating-service',
          database: 'connected',
          timestamp: new Date().toISOString()
        })
      });

      const isHealthy = await client.checkHealth();

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3003/api/v1/health'
      );
      expect(isHealthy).toBe(true);
    });

    it('should return false for unhealthy service', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({
          status: 'unhealthy',
          service: 'credit-rating-service',
          database: 'disconnected',
          timestamp: new Date().toISOString()
        })
      });

      const isHealthy = await client.checkHealth();

      expect(isHealthy).toBe(false);
    });

    it('should handle network errors gracefully', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

      const isHealthy = await client.checkHealth();

      expect(isHealthy).toBe(false);
    });

    it('should not require authentication for health check', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: 'healthy' })
      });

      await client.checkHealth();

      expect(mockGetAuthToken).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should provide meaningful error messages', async () => {
      const errorScenarios = [
        {
          response: {
            ok: false,
            json: async () => ({ error: { message: 'SSN format invalid' } })
          },
          expectedError: 'SSN format invalid'
        },
        {
          response: {
            ok: false,
            json: async () => ({ error: { message: 'Insufficient permissions' } })
          },
          expectedError: 'Insufficient permissions'
        },
        {
          response: {
            ok: false,
            json: async () => ({ error: {} })
          },
          expectedError: 'Search failed'
        },
        {
          response: {
            ok: false,
            json: async () => ({})
          },
          expectedError: 'Search failed'
        }
      ];

      for (const scenario of errorScenarios) {
        (global.fetch as any).mockResolvedValueOnce(scenario.response);

        await expect(client.searchConsumers('Test'))
          .rejects.toThrow(scenario.expectedError);
      }
    });

    it('should handle JSON parsing errors', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => {
          throw new Error('Invalid JSON');
        }
      });

      await expect(client.searchConsumers('Test'))
        .rejects.toThrow('Invalid JSON');
    });
  });

  describe('TypeScript Types', () => {
    it('should enforce proper types for search results', async () => {
      // REQ-021: TypeScript patterns
      const results: SearchResult[] = [
        { fullName: 'Test User', ssn: 'XXX-XX-1234' }
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results })
      });

      const typedResults = await client.searchConsumers('Test');
      
      // TypeScript should enforce these properties exist
      expect(typedResults[0].fullName).toBeDefined();
      expect(typedResults[0].ssn).toBeDefined();
    });

    it('should enforce proper types for credit reports', async () => {
      const mockReport: CreditReport = {
        consumer: {
          ssn: '123-45-6789',
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: new Date('1980-01-01'),
          currentAddress: {
            street: '123 Main St',
            city: 'Anytown',
            state: 'CA',
            zipCode: '12345'
          }
        },
        creditScore: 700,
        currentAccounts: [],
        publicRecords: []
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockReport
      });

      const report = await client.pullSoftReport('123-45-6789');
      
      // TypeScript should enforce these properties exist
      expect(report.consumer.ssn).toBeDefined();
      expect(report.creditScore).toBeDefined();
      expect(report.currentAccounts).toBeDefined();
      expect(report.publicRecords).toBeDefined();
    });
  });

  describe('Configuration', () => {
    it('should handle different base URLs', async () => {
      const customClient = new CreditRatingClient({
        baseUrl: 'https://api.example.com',
        getAuthToken: mockGetAuthToken
      });

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: [] })
      });

      await customClient.searchConsumers('Test');

      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.example.com/api/v1/search',
        expect.any(Object)
      );
    });

    it('should handle trailing slashes in base URL', async () => {
      const customClient = new CreditRatingClient({
        baseUrl: 'http://localhost:3003/',
        getAuthToken: mockGetAuthToken
      });

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: [] })
      });

      await customClient.searchConsumers('Test');

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3003/api/v1/search',
        expect.any(Object)
      );
    });
  });
});