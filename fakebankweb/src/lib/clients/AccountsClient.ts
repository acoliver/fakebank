import { AccountsClient as BaseAccountsClient } from '@fakebank/accounts-client';
import { env } from '@lib/env';
import { logger } from '@utils/logger';
import { BaseError, NotFoundError } from '@utils/errors';
import type { 
  Account, 
  Transaction,
  AccountSearchRequest,
  PaginatedResponse,
  PaginationParams
} from '@/types';

/**
 * Client wrapper for Accounts Service API
 */
export class AccountsClient {
  private client: any;

  constructor(baseUrl?: string) {
    this.client = new BaseAccountsClient({
      baseUrl: baseUrl || env.ACCOUNTS_SERVICE_URL
    });
  }

  /**
   * Get account by ID
   */
  async getAccount(token: string, accountId: string): Promise<Account> {
    try {
      this.client.setToken(token);
      const account = await this.client.getAccountById(accountId);
      return this.mapAccount(account);
    } catch (error) {
      logger.error('Get account failed', { error, accountId });
      if (error instanceof Error && error.message.includes('404')) {
        throw new NotFoundError('Account not found');
      }
      throw new BaseError('Failed to get account', 'GET_ACCOUNT_FAILED', 500, error as Error);
    }
  }

  /**
   * Get accounts by customer ID
   */
  async getAccountsByCustomer(token: string, customerId: string): Promise<Account[]> {
    try {
      this.client.setToken(token);
      const accounts = await this.client.getAccountsByConsumer(customerId);
      return accounts.map(account => this.mapAccount(account));
    } catch (error) {
      logger.error('Get accounts by customer failed', { error, customerId });
      throw new BaseError('Failed to get customer accounts', 'GET_CUSTOMER_ACCOUNTS_FAILED', 500, error as Error);
    }
  }

  /**
   * Search accounts
   */
  async searchAccounts(
    token: string, 
    request: AccountSearchRequest,
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<Account>> {
    try {
      this.client.setToken(token);
      
      const searchParams: any = {
        page: pagination?.page || 1,
        limit: pagination?.limit || pagination?.pageSize || 20
      };
      
      if (request.accountNumber) {
        // Search by account number directly
        const account = await this.client.getAccountByNumber(request.accountNumber);
        return {
          data: [this.mapAccount(account)],
          total: 1,
          page: 1,
          limit: 1,
          totalPages: 1
        };
      }
      
      if (request.consumerId) searchParams.consumerId = request.consumerId;
      if (request.type) searchParams.type = request.type;
      if (request.status) searchParams.status = request.status;
      
      const response = await this.client.searchAccounts(searchParams);
      
      return {
        data: response.data.map(account => this.mapAccount(account)),
        total: response.total,
        page: response.page,
        limit: response.pageSize,
        totalPages: Math.ceil(response.total / response.pageSize)
      };
    } catch (error) {
      logger.error('Search accounts failed', { error, request });
      throw new BaseError('Failed to search accounts', 'SEARCH_ACCOUNTS_FAILED', 500, error as Error);
    }
  }

  /**
   * Get account transactions
   */
  async getTransactions(
    token: string, 
    accountId: string,
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<Transaction>> {
    try {
      this.client.setToken(token);
      // The accounts service doesn't have a separate transactions endpoint
      // Transactions would typically come from a separate service
      // For now, return empty transactions
      return {
        data: [],
        total: 0,
        page: pagination?.page || 1,
        limit: pagination?.limit || pagination?.pageSize || 20,
        totalPages: 0
      };
    } catch (error) {
      logger.error('Get transactions failed', { error, accountId });
      throw new BaseError('Failed to get transactions', 'GET_TRANSACTIONS_FAILED', 500, error as Error);
    }
  }

  /**
   * Get transaction by ID
   */
  async getTransaction(token: string, transactionId: string): Promise<Transaction> {
    // The accounts service doesn't have transaction endpoints
    throw new BaseError('Transactions not available', 'FEATURE_NOT_AVAILABLE', 501);
  }

  /**
   * Get recent transactions for a customer
   */
  async getRecentTransactionsByCustomer(
    token: string, 
    customerId: string,
    limit?: number
  ): Promise<Transaction[]> {
    // The accounts service doesn't have transaction endpoints
    return [];
  }

  /**
   * Create a new account
   */
  async createAccount(token: string, account: Partial<Account>): Promise<Account> {
    try {
      this.client.setToken(token);
      
      const createDto: any = {
        consumerId: account.consumerId,
        type: account.type || 'DEPOSIT',
        currency: account.currency || 'USD',
        initialBalance: account.balance || 0,
        name: (account as any).name || `${account.type || account.accountType} Account`
      };
      
      const created = await this.client.createAccount(createDto);
      return this.mapAccount(created);
    } catch (error) {
      logger.error('Create account failed', { error });
      throw new BaseError('Failed to create account', 'CREATE_ACCOUNT_FAILED', 500, error as Error);
    }
  }

  /**
   * Update account status
   */
  async updateAccountStatus(
    token: string, 
    accountId: string, 
    status: Account['status']
  ): Promise<Account> {
    try {
      this.client.setToken(token);
      const updated = await this.client.updateAccount(accountId, { status });
      return this.mapAccount(updated);
    } catch (error) {
      logger.error('Update account status failed', { error, accountId, status });
      throw new BaseError('Failed to update account status', 'UPDATE_ACCOUNT_STATUS_FAILED', 500, error as Error);
    }
  }

  /**
   * Get account balance
   */
  async getAccountBalance(token: string, accountId: string): Promise<{
    balance: number;
    availableBalance: number;
    currency: string;
  }> {
    try {
      this.client.setToken(token);
      const account = await this.client.getAccountById(accountId);
      return {
        balance: account.balance,
        availableBalance: account.availableBalance || account.balance,
        currency: account.currency
      };
    } catch (error) {
      logger.error('Get account balance failed', { error, accountId });
      throw new BaseError('Failed to get account balance', 'GET_ACCOUNT_BALANCE_FAILED', 500, error as Error);
    }
  }

  /**
   * Map external account to internal format
   */
  private mapAccount(account: any): Account {
    return {
      id: account.id,
      accountNumber: account.accountNumber,
      consumerId: account.consumerId,
      accountType: account.type,
      type: account.type,
      status: account.status,
      balance: account.balance,
      availableBalance: account.availableBalance || account.balance,
      currency: account.currency,
      openedDate: new Date(account.createdAt),
      createdAt: new Date(account.createdAt),
      lastActivityDate: account.lastActivityAt ? new Date(account.lastActivityAt) : new Date(account.updatedAt),
      customerId: account.consumerId
    };
  }
}