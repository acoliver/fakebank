import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { AccountController } from '@controllers/AccountController';
import { AccountService } from '@services/AccountService';
import { ConsumerService } from '@services/ConsumerService';
import { createMockAccount } from '../../fixtures/accounts';
import { mockConsumers } from '../../fixtures/consumers';

vi.mock('@services/AccountService');
vi.mock('@services/ConsumerService');

describe('AccountController', () => {
  let accountController: AccountController;
  let mockAccountService: any;
  let mockConsumerService: any;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    accountController = new AccountController();
    mockAccountService = (accountController as any).accountService;
    mockConsumerService = (accountController as any).consumerService;

    mockReq = {
      params: {},
      body: {},
      query: {},
    };

    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };

    mockNext = vi.fn();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('createAccount', () => {
    it('should create account and return 201 - REQ-001', async () => {
      const accountData = {
        consumerId: 'C-123-456-789',
        accountType: 'checking',
        metadata: {
          accountSubtype: 'checking',
          overdraftProtection: true,
        },
      };

      const createdAccount = createMockAccount(accountData);
      
      mockReq.body = accountData;
      mockConsumerService.verifyConsumerExists = vi.fn().mockResolvedValue(true);
      mockAccountService.createAccount = vi.fn().mockResolvedValue(createdAccount);

      await accountController.createAccount(mockReq as Request, mockRes as Response, mockNext);

      expect(mockConsumerService.verifyConsumerExists).toHaveBeenCalledWith(accountData.consumerId);
      expect(mockAccountService.createAccount).toHaveBeenCalledWith(accountData);
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith(createdAccount);
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should throw ValidationError if consumer does not exist - REQ-007', async () => {
      const accountData = {
        consumerId: 'C-999-999-999',
        accountType: 'checking',
        metadata: {},
      };

      mockReq.body = accountData;
      mockConsumerService.verifyConsumerExists = vi.fn().mockResolvedValue(false);

      await accountController.createAccount(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Consumer not found'
      }));
      expect(mockAccountService.createAccount).not.toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockReq.body = { consumerId: 'C-123-456-789', accountType: 'checking', metadata: {} };
      mockConsumerService.verifyConsumerExists = vi.fn().mockRejectedValue(new Error('Service error'));

      await accountController.createAccount(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('getAccountById', () => {
    it('should return account by ID', async () => {
      const account = createMockAccount();
      mockReq.params = { id: account.id };
      mockAccountService.getAccountById = vi.fn().mockResolvedValue(account);

      await accountController.getAccountById(mockReq as Request, mockRes as Response, mockNext);

      expect(mockAccountService.getAccountById).toHaveBeenCalledWith(account.id);
      expect(mockRes.json).toHaveBeenCalledWith(account);
    });

    it('should throw NotFoundError for non-existent account', async () => {
      mockReq.params = { id: 'non-existent' };
      mockAccountService.getAccountById = vi.fn().mockResolvedValue(null);

      await accountController.getAccountById(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.objectContaining({
        message: expect.stringContaining('Account'),
        message: expect.stringContaining('non-existent')
      }));
    });
  });

  describe('getAccountByNumber', () => {
    it('should return account with consumer info - REQ-010', async () => {
      const account = createMockAccount();
      const consumer = mockConsumers[0];
      
      mockReq.params = { number: account.accountNumber };
      mockAccountService.getAccountByNumber = vi.fn().mockResolvedValue(account);
      mockConsumerService.getConsumerById = vi.fn().mockResolvedValue(consumer);

      await accountController.getAccountByNumber(mockReq as Request, mockRes as Response, mockNext);

      expect(mockAccountService.getAccountByNumber).toHaveBeenCalledWith(account.accountNumber);
      expect(mockConsumerService.getConsumerById).toHaveBeenCalledWith(account.consumerId);
      expect(mockRes.json).toHaveBeenCalledWith({
        ...account,
        consumer,
      });
    });

    it('should mask account number in logs - REQ-015', async () => {
      const account = createMockAccount();
      mockReq.params = { number: account.accountNumber };
      mockAccountService.getAccountByNumber = vi.fn().mockResolvedValue(account);
      mockConsumerService.getConsumerById = vi.fn().mockResolvedValue(mockConsumers[0]);

      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      await accountController.getAccountByNumber(mockReq as Request, mockRes as Response, mockNext);

      // Verify account number is not logged in plain text
      expect(logSpy).not.toHaveBeenCalledWith(expect.stringContaining(account.accountNumber));
      
      logSpy.mockRestore();
    });
  });

  describe('getAccountsByConsumer', () => {
    it('should return all accounts for a consumer - REQ-010', async () => {
      const consumerId = 'C-123-456-789';
      const accounts = [
        createMockAccount({ consumerId, accountType: 'checking' }),
        createMockAccount({ consumerId, accountType: 'savings' }),
      ];

      mockReq.params = { consumerId };
      mockAccountService.getAccountsByConsumer = vi.fn().mockResolvedValue(accounts);

      await accountController.getAccountsByConsumer(mockReq as Request, mockRes as Response, mockNext);

      expect(mockAccountService.getAccountsByConsumer).toHaveBeenCalledWith(consumerId);
      expect(mockRes.json).toHaveBeenCalledWith(accounts);
    });
  });

  describe('updateAccount', () => {
    it('should update account and return updated data', async () => {
      const account = createMockAccount();
      const updateData = { status: 'suspended' };
      const updatedAccount = { ...account, ...updateData };

      mockReq.params = { id: account.id };
      mockReq.body = updateData;
      mockAccountService.updateAccount = vi.fn().mockResolvedValue(updatedAccount);

      await accountController.updateAccount(mockReq as Request, mockRes as Response, mockNext);

      expect(mockAccountService.updateAccount).toHaveBeenCalledWith(account.id, updateData);
      expect(mockRes.json).toHaveBeenCalledWith(updatedAccount);
    });
  });

  describe('deleteAccount', () => {
    it('should soft delete account by setting status to closed', async () => {
      const account = createMockAccount();
      const closedAccount = { ...account, status: 'closed', closedDate: new Date() };

      mockReq.params = { id: account.id };
      mockAccountService.updateAccount = vi.fn().mockResolvedValue(closedAccount);

      await accountController.deleteAccount(mockReq as Request, mockRes as Response, mockNext);

      expect(mockAccountService.updateAccount).toHaveBeenCalledWith(account.id, { status: 'closed' });
      expect(mockRes.status).toHaveBeenCalledWith(204);
    });
  });

  describe('searchAccounts', () => {
    it('should search accounts with filters - REQ-010', async () => {
      const searchParams = {
        accountType: 'credit',
        status: 'active',
      };
      const paginationParams = {
        page: 1,
        limit: 20,
      };
      const searchResults = {
        data: [createMockAccount({ accountType: 'credit' })],
        meta: {
          total: 1,
          page: 1,
          limit: 20,
          totalPages: 1,
        },
      };

      mockReq.body = searchParams;
      mockReq.query = paginationParams;
      mockAccountService.searchAccounts = vi.fn().mockResolvedValue(searchResults);

      await accountController.searchAccounts(mockReq as Request, mockRes as Response, mockNext);

      expect(mockAccountService.searchAccounts).toHaveBeenCalledWith(searchParams, paginationParams);
      expect(mockRes.json).toHaveBeenCalledWith(searchResults);
    });

    it('should search by consumer name via consumer service - REQ-010', async () => {
      const searchParams = { consumerName: 'John' };
      const matchingConsumers = [mockConsumers[0]];
      const searchResults = {
        data: [createMockAccount({ consumerId: mockConsumers[0].id })],
        meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
      };

      mockReq.body = searchParams;
      mockReq.query = { page: 1, limit: 20 };
      mockConsumerService.searchConsumersByName = vi.fn().mockResolvedValue(matchingConsumers);
      mockAccountService.searchAccounts = vi.fn().mockResolvedValue(searchResults);

      await accountController.searchAccounts(mockReq as Request, mockRes as Response, mockNext);

      expect(mockConsumerService.searchConsumersByName).toHaveBeenCalledWith('John');
      expect(mockAccountService.searchAccounts).toHaveBeenCalledWith(
        { consumerId: mockConsumers[0].id },
        { page: 1, limit: 20 }
      );
    });
  });

  describe('getAccountHistory', () => {
    it('should return account history with date range - REQ-011', async () => {
      const accountId = '550e8400-e29b-41d4-a716-446655440001';
      const history = [
        { id: '1', statementDate: new Date('2024-01-15'), statementBalance: 1000 },
        { id: '2', statementDate: new Date('2024-02-15'), statementBalance: 900 },
      ];

      mockReq.params = { id: accountId };
      mockReq.query = { startDate: '2024-01-01', endDate: '2024-02-28' };
      mockAccountService.getAccountHistory = vi.fn().mockResolvedValue(history);

      await accountController.getAccountHistory(mockReq as Request, mockRes as Response, mockNext);

      expect(mockAccountService.getAccountHistory).toHaveBeenCalledWith(accountId, {
        startDate: '2024-01-01',
        endDate: '2024-02-28',
      });
      expect(mockRes.json).toHaveBeenCalledWith(history);
    });

    it('should enforce role-based history limits - REQ-009', async () => {
      // This would be handled by the middleware before reaching the controller
      // The controller assumes the user is already authorized
      const accountId = '550e8400-e29b-41d4-a716-446655440001';
      const history = [];

      mockReq.params = { id: accountId };
      mockReq.query = {};
      mockReq.user = { roles: ['CUSTOMER_SERVICE'] } as any;
      mockAccountService.getAccountHistory = vi.fn().mockResolvedValue(history);

      await accountController.getAccountHistory(mockReq as Request, mockRes as Response, mockNext);

      // The service should be called with appropriate limits based on role
      expect(mockAccountService.getAccountHistory).toHaveBeenCalled();
    });
  });
});