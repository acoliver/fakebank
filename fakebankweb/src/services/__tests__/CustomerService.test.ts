import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CustomerService, getCustomerService } from '../CustomerService';
import { 
  AccountsClient, 
  ConsumerClient, 
  CreditRatingClient,
  RiskAssessmentClient 
} from '@lib/clients';
import type { CustomerProfile, Consumer, Account, CreditRating, Transaction } from '@/types';

vi.mock('@lib/clients');

describe('CustomerService', () => {
  let customerService: CustomerService;
  let mockAccountsClient: any;
  let mockConsumerClient: any;
  let mockCreditRatingClient: any;
  let mockRiskAssessmentClient: any;

  const mockConsumer: Consumer = {
    id: 'consumer-123',
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: new Date('1980-01-01'),
    ssn: 'XXX-XX-1234',
    email: 'john.doe@email.com',
    phone: '+1234567890',
    address: {
      street1: '123 Main St',
      city: 'Springfield',
      state: 'IL',
      zipCode: '62701',
      country: 'USA',
    },
    employmentStatus: 'EMPLOYED',
    annualIncome: 75000,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockAccountsClient = {
      getAccountsByCustomer: vi.fn(),
      searchAccounts: vi.fn(),
      getRecentTransactionsByCustomer: vi.fn(),
    };
    
    mockConsumerClient = {
      getConsumer: vi.fn(),
      searchConsumers: vi.fn(),
      createConsumer: vi.fn(),
      updateConsumer: vi.fn(),
    };
    
    mockCreditRatingClient = {
      getCurrentRating: vi.fn(),
    };
    
    mockRiskAssessmentClient = {
      getApplicationsByConsumer: vi.fn(),
    };

    (AccountsClient as any).mockImplementation(() => mockAccountsClient);
    (ConsumerClient as any).mockImplementation(() => mockConsumerClient);
    (CreditRatingClient as any).mockImplementation(() => mockCreditRatingClient);
    (RiskAssessmentClient as any).mockImplementation(() => mockRiskAssessmentClient);
    
    customerService = new CustomerService();
  });

  describe('getCustomerProfile', () => {
    it('should aggregate customer data from multiple services [REQ-003]', async () => {
      const mockAccounts: Account[] = [
        {
          id: 'acc-1',
          accountNumber: '1234567890',
          accountType: 'CHECKING',
          balance: 5000,
          availableBalance: 4500,
          currency: 'USD',
          status: 'ACTIVE',
          openedDate: new Date(),
          lastActivityDate: new Date(),
          customerId: 'consumer-123',
        },
      ];

      const mockCreditRating: CreditRating = {
        id: 'rating-123',
        consumerId: 'consumer-123',
        score: 750,
        rating: 'GOOD',
        reportDate: new Date(),
        bureau: 'EQUIFAX',
        factors: [],
      };

      const mockTransactions: Transaction[] = [
        {
          id: 'txn-1',
          accountId: 'acc-1',
          amount: 150,
          type: 'DEBIT',
          description: 'Purchase',
          category: 'Shopping',
          date: new Date(),
          balance: 4850,
        },
      ];

      mockConsumerClient.getConsumer.mockResolvedValue(mockConsumer);
      mockAccountsClient.getAccountsByCustomer.mockResolvedValue(mockAccounts);
      mockCreditRatingClient.getCurrentRating.mockResolvedValue(mockCreditRating);
      mockAccountsClient.getRecentTransactionsByCustomer.mockResolvedValue(mockTransactions);
      mockRiskAssessmentClient.getApplicationsByConsumer.mockResolvedValue({ data: [], total: 0 });

      const result = await customerService.getCustomerProfile('token', 'consumer-123');

      expect(result.consumer).toEqual(mockConsumer);
      expect(result.accounts).toEqual(mockAccounts);
      expect(result.creditRatings).toContain(mockCreditRating);
      expect(result.recentTransactions).toEqual(mockTransactions);
    });
  });

  describe('searchCustomers', () => {
    it('should search customers with unified filters [REQ-002]', async () => {
      const mockResponse = {
        data: [mockConsumer],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      mockConsumerClient.searchConsumers.mockResolvedValue(mockResponse);

      const result = await customerService.searchCustomers('token', { query: 'John' });

      expect(result).toEqual(mockResponse);
      expect(mockConsumerClient.searchConsumers).toHaveBeenCalled();
    });
  });

  describe('searchByAccountNumber', () => {
    it('should search by account number and return customer [REQ-002]', async () => {
      const mockAccount: Account = {
        id: 'acc-1',
        accountNumber: '1234567890',
        accountType: 'CHECKING',
        balance: 5000,
        availableBalance: 4500,
        currency: 'USD',
        status: 'ACTIVE',
        openedDate: new Date(),
        lastActivityDate: new Date(),
        customerId: 'consumer-123',
      };

      mockAccountsClient.searchAccounts.mockResolvedValue({
        data: [mockAccount],
        total: 1,
      });
      mockConsumerClient.getConsumer.mockResolvedValue(mockConsumer);

      const result = await customerService.searchByAccountNumber('token', '1234567890');

      expect(result).not.toBeNull();
      expect(result?.account).toEqual(mockAccount);
      expect(result?.consumer).toEqual(mockConsumer);
    });
  });

  describe('searchByCreditCard', () => {
    it('should search by credit card number [REQ-002]', async () => {
      const mockCreditCard: Account = {
        id: 'acc-cc-1',
        accountNumber: '4111111111111111',
        accountType: 'CREDIT_CARD',
        balance: -1500,
        availableBalance: 3500,
        currency: 'USD',
        status: 'ACTIVE',
        openedDate: new Date(),
        lastActivityDate: new Date(),
        customerId: 'consumer-123',
      };

      mockAccountsClient.searchAccounts.mockResolvedValue({
        data: [mockCreditCard],
        total: 1,
      });
      mockConsumerClient.getConsumer.mockResolvedValue(mockConsumer);

      const result = await customerService.searchByCreditCard('token', '4111111111111111');

      expect(result).not.toBeNull();
      expect(result?.account.accountType).toBe('CREDIT_CARD');
    });
  });

  describe('getCustomerTimeline', () => {
    it('should create unified timeline of customer activity [REQ-003]', async () => {
      // Mock various activities
      const result = await customerService.getCustomerTimeline('token', 'consumer-123');

      expect(result.events).toBeDefined();
      expect(Array.isArray(result.events)).toBe(true);
    });
  });

  describe('getCustomerRiskProfile', () => {
    it('should calculate customer risk profile', async () => {
      mockCreditRatingClient.getCurrentRating.mockResolvedValue({
        score: 750,
        rating: 'GOOD',
      });

      const result = await customerService.getCustomerRiskProfile('token', 'consumer-123');

      expect(result.creditScore).toBe(750);
      expect(result.accountHealth).toBeDefined();
    });
  });

  describe('singleton pattern', () => {
    it('should return same instance', () => {
      const instance1 = getCustomerService();
      const instance2 = getCustomerService();

      expect(instance1).toBe(instance2);
    });
  });
});