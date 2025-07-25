import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AccountsClient } from '../AccountsClient';
import type { Account, Transaction, AccountSearchRequest, PaginatedResponse } from '@/types';

// Mock fetch globally
global.fetch = vi.fn();

describe('AccountsClient', () => {
  let client: AccountsClient;
  const mockToken = 'mock-jwt-token';
  const baseUrl = 'http://localhost:3002';

  beforeEach(() => {
    client = new AccountsClient(baseUrl);
    vi.clearAllMocks();
  });

  describe('getAccount', () => {
    it('should fetch account by ID', async () => {
      const accountId = 'acc-123';
      const mockAccount: Account = {
        id: accountId,
        accountNumber: '1234567890',
        accountType: 'CHECKING',
        balance: 5000.00,
        availableBalance: 4500.00,
        currency: 'USD',
        status: 'ACTIVE',
        openedDate: new Date('2023-01-01'),
        lastActivityDate: new Date('2024-01-15'),
        customerId: 'cust-123',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockAccount,
      });

      const result = await client.getAccount(mockToken, accountId);

      expect(result).toEqual(mockAccount);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/accounts/${accountId}`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });

    it('should handle account not found', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Account not found' }),
      });

      await expect(client.getAccount(mockToken, 'invalid-id')).rejects.toThrow('Account not found');
    });
  });

  describe('getAccountsByCustomer', () => {
    it('should fetch all accounts for a customer [REQ-003]', async () => {
      const customerId = 'cust-123';
      const mockAccounts: Account[] = [
        {
          id: 'acc-1',
          accountNumber: '1234567890',
          accountType: 'CHECKING',
          balance: 5000.00,
          availableBalance: 4500.00,
          currency: 'USD',
          status: 'ACTIVE',
          openedDate: new Date('2023-01-01'),
          lastActivityDate: new Date('2024-01-15'),
          customerId,
        },
        {
          id: 'acc-2',
          accountNumber: '0987654321',
          accountType: 'SAVINGS',
          balance: 15000.00,
          availableBalance: 15000.00,
          currency: 'USD',
          status: 'ACTIVE',
          openedDate: new Date('2023-01-01'),
          lastActivityDate: new Date('2024-01-10'),
          customerId,
        },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockAccounts,
      });

      const result = await client.getAccountsByCustomer(mockToken, customerId);

      expect(result).toEqual(mockAccounts);
      expect(result).toHaveLength(2);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/accounts?customerId=${customerId}`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });
  });

  describe('searchAccounts', () => {
    it('should search accounts by account number [REQ-002]', async () => {
      const searchRequest: AccountSearchRequest = {
        accountNumber: '1234',
      };

      const mockResponse: PaginatedResponse<Account> = {
        data: [
          {
            id: 'acc-1',
            accountNumber: '1234567890',
            accountType: 'CHECKING',
            balance: 5000.00,
            availableBalance: 4500.00,
            currency: 'USD',
            status: 'ACTIVE',
            openedDate: new Date('2023-01-01'),
            lastActivityDate: new Date('2024-01-15'),
            customerId: 'cust-123',
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.searchAccounts(mockToken, searchRequest);

      expect(result).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/accounts/search`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({ ...searchRequest, page: 1, limit: 10 }),
        })
      );
    });

    it('should handle partial account number search', async () => {
      const searchRequest: AccountSearchRequest = {
        accountNumber: '123', // Partial search
      };

      const mockResponse: PaginatedResponse<Account> = {
        data: [
          {
            id: 'acc-1',
            accountNumber: '1234567890',
            accountType: 'CHECKING',
            balance: 5000.00,
            availableBalance: 4500.00,
            currency: 'USD',
            status: 'ACTIVE',
            openedDate: new Date('2023-01-01'),
            lastActivityDate: new Date('2024-01-15'),
            customerId: 'cust-123',
          },
          {
            id: 'acc-2',
            accountNumber: '1235555555',
            accountType: 'SAVINGS',
            balance: 10000.00,
            availableBalance: 10000.00,
            currency: 'USD',
            status: 'ACTIVE',
            openedDate: new Date('2023-02-01'),
            lastActivityDate: new Date('2024-01-10'),
            customerId: 'cust-456',
          },
        ],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.searchAccounts(mockToken, searchRequest);

      expect(result.data).toHaveLength(2);
      expect(result.data.every(acc => acc.accountNumber.startsWith('123'))).toBe(true);
    });
  });

  describe('getTransactions', () => {
    it('should fetch account transactions with pagination', async () => {
      const accountId = 'acc-123';
      const mockResponse: PaginatedResponse<Transaction> = {
        data: [
          {
            id: 'txn-1',
            accountId,
            amount: 150.00,
            type: 'DEBIT',
            description: 'Online Purchase - Amazon',
            category: 'Shopping',
            date: new Date('2024-01-15'),
            balance: 4850.00,
          },
          {
            id: 'txn-2',
            accountId,
            amount: 2500.00,
            type: 'CREDIT',
            description: 'Direct Deposit - Salary',
            category: 'Income',
            date: new Date('2024-01-14'),
            balance: 5000.00,
          },
        ],
        total: 50,
        page: 1,
        limit: 10,
        totalPages: 5,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.getTransactions(mockToken, accountId, { page: 1, limit: 10 });

      expect(result).toEqual(mockResponse);
      expect(result.data).toHaveLength(2);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/accounts/${accountId}/transactions?page=1&limit=10`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });
  });

  describe('getRecentTransactionsByCustomer', () => {
    it('should fetch recent transactions across all customer accounts [REQ-003]', async () => {
      const customerId = 'cust-123';
      const mockTransactions: Transaction[] = [
        {
          id: 'txn-1',
          accountId: 'acc-1',
          amount: 150.00,
          type: 'DEBIT',
          description: 'Online Purchase',
          category: 'Shopping',
          date: new Date('2024-01-15'),
          balance: 4850.00,
        },
        {
          id: 'txn-2',
          accountId: 'acc-2',
          amount: 500.00,
          type: 'CREDIT',
          description: 'Transfer In',
          category: 'Transfer',
          date: new Date('2024-01-14'),
          balance: 15500.00,
        },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockTransactions,
      });

      const result = await client.getRecentTransactionsByCustomer(mockToken, customerId, 10);

      expect(result).toEqual(mockTransactions);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/customers/${customerId}/transactions/recent?limit=10`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });
  });

  describe('updateAccountStatus', () => {
    it('should update account status', async () => {
      const accountId = 'acc-123';
      const newStatus = 'FROZEN' as const;
      const mockUpdatedAccount: Account = {
        id: accountId,
        accountNumber: '1234567890',
        accountType: 'CHECKING',
        balance: 5000.00,
        availableBalance: 0, // Frozen account
        currency: 'USD',
        status: newStatus,
        openedDate: new Date('2023-01-01'),
        lastActivityDate: new Date('2024-01-15'),
        customerId: 'cust-123',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockUpdatedAccount,
      });

      const result = await client.updateAccountStatus(mockToken, accountId, newStatus);

      expect(result.status).toBe(newStatus);
      expect(result.availableBalance).toBe(0);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/accounts/${accountId}/status`,
        expect.objectContaining({
          method: 'PATCH',
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({ status: newStatus }),
        })
      );
    });
  });

  describe('getAccountBalance', () => {
    it('should fetch current account balance', async () => {
      const accountId = 'acc-123';
      const mockBalance = {
        balance: 5000.00,
        availableBalance: 4500.00,
        currency: 'USD',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockBalance,
      });

      const result = await client.getAccountBalance(mockToken, accountId);

      expect(result).toEqual(mockBalance);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/accounts/${accountId}/balance`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });
  });
});