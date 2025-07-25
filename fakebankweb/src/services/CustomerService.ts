import { BaseError, NotFoundError } from '@utils/errors';
import { logger } from '@utils/logger';
import { env } from '@lib/env';
import { 
  AccountsClient, 
  ConsumerClient, 
  CreditRatingClient,
  RiskAssessmentClient 
} from '@lib/clients';
import type { 
  CustomerProfile, 
  Consumer, 
  Account,
  CreditRating,
  Transaction,
  CreditApplication,
  PaginatedResponse,
  PaginationParams,
  SearchFilters
} from '@/types';

/**
 * Service for aggregating customer data from multiple backend services
 */
export class CustomerService {
  private accountsClient: AccountsClient;
  private consumerClient: ConsumerClient;
  private creditRatingClient: CreditRatingClient;
  private riskAssessmentClient: RiskAssessmentClient;

  constructor() {
    this.accountsClient = new AccountsClient();
    this.consumerClient = new ConsumerClient();
    this.creditRatingClient = new CreditRatingClient();
    this.riskAssessmentClient = new RiskAssessmentClient();
  }

  /**
   * Get complete customer profile with all related data
   */
  async getCustomerProfile(token: string, customerId: string): Promise<CustomerProfile> {
    try {
      logger.info('Fetching customer profile', { customerId });
      
      // Fetch data from all services in parallel
      const [consumer, accounts, creditRating, applications] = await Promise.all([
        this.consumerClient.getConsumer(token, customerId),
        this.accountsClient.getAccountsByCustomer(token, customerId),
        this.creditRatingClient.getCurrentRating(token, customerId).catch(err => {
          logger.warn('Failed to get credit rating', { error: err });
          return null;
        }),
        this.riskAssessmentClient.getApplicationsByConsumer(token, customerId).catch(err => {
          logger.warn('Failed to get applications', { error: err });
          return { data: [], total: 0, page: 1, limit: 20, totalPages: 0 };
        })
      ]);
      
      return {
        consumer,
        accounts,
        creditRating,
        applications: applications.data,
        creditRatings: [],
        recentTransactions: []
      };
    } catch (error) {
      logger.error('Failed to get customer profile', { error, customerId });
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new BaseError('Failed to get customer profile', 'GET_PROFILE_FAILED', 500, error as Error);
    }
  }

  /**
   * Search customers across all services
   */
  async searchCustomers(
    token: string,
    filters: SearchFilters,
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<Consumer>> {
    try {
      logger.info('Searching customers', { filters });
      
      // Check if mock data is enabled
      if (env.ENABLE_MOCK_DATA === 'true') {
        return this.getMockCustomers(filters, pagination);
      }
      
      // Convert filters to consumer search request
      const searchRequest: any = {};
      
      if (filters.query) {
        // Check if it's an ID, email, or name
        if (filters.query.includes('@')) {
          searchRequest.email = filters.query;
        } else if (filters.query.match(/^[a-zA-Z0-9-]+$/)) {
          searchRequest.id = filters.query;
        } else {
          searchRequest.name = filters.query;
        }
      }
      
      if (filters.type === 'name') searchRequest.name = filters.query;
      if (filters.type === 'email') searchRequest.email = filters.query;
      if (filters.type === 'phone') searchRequest.phone = filters.query;
      if (filters.type === 'id') searchRequest.id = filters.query;
      
      return await this.consumerClient.searchConsumers(token, searchRequest, pagination);
    } catch (error) {
      logger.error('Customer search failed', { error, filters });
      
      // Fallback to mock data if service fails
      if (env.ENABLE_MOCK_DATA === 'true') {
        logger.warn('Falling back to mock data');
        return this.getMockCustomers(filters, pagination);
      }
      
      throw new BaseError('Failed to search customers', 'SEARCH_CUSTOMERS_FAILED', 500, error as Error);
    }
  }

  /**
   * Search by account number
   */
  async searchByAccountNumber(
    token: string,
    accountNumber: string
  ): Promise<{
    account: Account;
    consumer: Consumer;
  } | null> {
    try {
      logger.info('Searching by account number', { accountNumber });
      
      // Search for account
      const accountsResult = await this.accountsClient.searchAccounts(
        token,
        { accountNumber },
        { page: 1, limit: 1 }
      );
      
      if (accountsResult.data.length === 0) {
        return null;
      }
      
      const account = accountsResult.data[0];
      
      // Get consumer details
      const consumer = await this.consumerClient.getConsumer(token, account.consumerId);
      
      return { account, consumer };
    } catch (error) {
      logger.error('Search by account number failed', { error, accountNumber });
      return null;
    }
  }

  /**
   * Search by credit card number
   */
  async searchByCreditCard(
    token: string,
    cardNumber: string
  ): Promise<{
    account: Account;
    consumer: Consumer;
  } | null> {
    try {
      logger.info('Searching by credit card');
      
      // For security, we should mask the card number in logs
      const maskedCard = cardNumber.slice(0, 4) + '****' + cardNumber.slice(-4);
      
      // Search for account by card number (assuming account number contains card info)
      const accountsResult = await this.accountsClient.searchAccounts(
        token,
        { accountNumber: cardNumber },
        { page: 1, limit: 1 }
      );
      
      if (accountsResult.data.length === 0) {
        return null;
      }
      
      const account = accountsResult.data[0];
      
      // Get consumer details
      const consumer = await this.consumerClient.getConsumer(token, account.consumerId);
      
      return { account, consumer };
    } catch (error) {
      logger.error('Search by credit card failed', { error });
      return null;
    }
  }

  /**
   * Get customer accounts
   */
  async getCustomerAccounts(token: string, customerId: string): Promise<Account[]> {
    try {
      return await this.accountsClient.getAccountsByCustomer(token, customerId);
    } catch (error) {
      logger.error('Get customer accounts failed', { error, customerId });
      throw new BaseError('Failed to get customer accounts', 'GET_ACCOUNTS_FAILED', 500, error as Error);
    }
  }

  /**
   * Get customer credit rating
   */
  async getCustomerCreditRating(token: string, customerId: string): Promise<CreditRating> {
    try {
      return await this.creditRatingClient.getCurrentRating(token, customerId);
    } catch (error) {
      logger.error('Get customer credit rating failed', { error, customerId });
      throw new BaseError('Failed to get credit rating', 'GET_CREDIT_RATING_FAILED', 500, error as Error);
    }
  }

  /**
   * Get customer recent transactions
   */
  async getCustomerRecentTransactions(
    token: string,
    customerId: string,
    limit?: number
  ): Promise<Transaction[]> {
    try {
      return await this.accountsClient.getRecentTransactionsByCustomer(token, customerId, limit);
    } catch (error) {
      logger.error('Get customer transactions failed', { error, customerId });
      return []; // Return empty array on error
    }
  }

  /**
   * Get customer applications
   */
  async getCustomerApplications(
    token: string,
    customerId: string,
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<CreditApplication>> {
    try {
      return await this.riskAssessmentClient.getApplicationsByConsumer(token, customerId, pagination);
    } catch (error) {
      logger.error('Get customer applications failed', { error, customerId });
      return {
        data: [],
        total: 0,
        page: pagination?.page || 1,
        limit: pagination?.pageSize || 20,
        totalPages: 0
      };
    }
  }

  /**
   * Create new customer
   */
  async createCustomer(token: string, customerData: Partial<Consumer>): Promise<Consumer> {
    try {
      logger.info('Creating new customer');
      return await this.consumerClient.createConsumer(token, customerData);
    } catch (error) {
      logger.error('Create customer failed', { error });
      throw new BaseError('Failed to create customer', 'CREATE_CUSTOMER_FAILED', 500, error as Error);
    }
  }

  /**
   * Update customer information
   */
  async updateCustomer(
    token: string,
    customerId: string,
    updates: Partial<Consumer>
  ): Promise<Consumer> {
    try {
      logger.info('Updating customer', { customerId });
      return await this.consumerClient.updateConsumer(token, customerId, updates);
    } catch (error) {
      logger.error('Update customer failed', { error, customerId });
      throw new BaseError('Failed to update customer', 'UPDATE_CUSTOMER_FAILED', 500, error as Error);
    }
  }

  /**
   * Get customer timeline (activity history)
   */
  async getCustomerTimeline(
    token: string,
    customerId: string,
    timeframe?: { from: Date; to: Date }
  ): Promise<{
    events: Array<{
      type: 'account_opened' | 'transaction' | 'application' | 'credit_check' | 'profile_update';
      date: Date;
      description: string;
      metadata?: Record<string, unknown>;
    }>;
  }> {
    try {
      const events: Array<{
        type: 'account_opened' | 'transaction' | 'application' | 'credit_check' | 'profile_update';
        date: Date;
        description: string;
        metadata?: Record<string, unknown>;
      }> = [];
      
      // Get accounts to find account opening dates
      const accounts = await this.accountsClient.getAccountsByCustomer(token, customerId);
      accounts.forEach(account => {
        events.push({
          type: 'account_opened',
          date: account.createdAt,
          description: `Opened ${account.type} account ${account.accountNumber}`,
          metadata: { accountId: account.id, accountType: account.type }
        });
      });
      
      // Get recent applications
      const applications = await this.riskAssessmentClient.getApplicationsByConsumer(token, customerId);
      applications.data.forEach(app => {
        events.push({
          type: 'application',
          date: app.createdAt,
          description: `Applied for ${app.productType} - ${app.status}`,
          metadata: { applicationId: app.id, productType: app.productType, status: app.status }
        });
      });
      
      // Sort events by date descending
      events.sort((a, b) => b.date.getTime() - a.date.getTime());
      
      // Filter by timeframe if provided
      const filteredEvents = timeframe
        ? events.filter(event => 
            event.date >= timeframe.from && event.date <= timeframe.to
          )
        : events;
      
      return { events: filteredEvents };
    } catch (error) {
      logger.error('Get customer timeline failed', { error, customerId });
      return { events: [] };
    }
  }

  /**
   * Get customer risk profile
   */
  async getCustomerRiskProfile(
    token: string,
    customerId: string
  ): Promise<{
    currentRiskLevel: string;
    creditScore: number;
    accountHealth: 'good' | 'fair' | 'poor';
    recentApplications: number;
    flags: string[];
  }> {
    try {
      // Fetch data in parallel
      const [creditRating, applications, accounts] = await Promise.all([
        this.creditRatingClient.getCurrentRating(token, customerId).catch(() => null),
        this.riskAssessmentClient.getApplicationsByConsumer(token, customerId).catch(() => ({ data: [] })),
        this.accountsClient.getAccountsByCustomer(token, customerId).catch(() => [])
      ]);
      
      // Calculate account health based on account statuses
      let accountHealth: 'good' | 'fair' | 'poor' = 'good';
      const delinquentAccounts = accounts.filter(a => 
        a.status === 'DELINQUENT' || a.status === 'DEFAULTED'
      );
      
      if (delinquentAccounts.length > 0) {
        accountHealth = delinquentAccounts.length > 1 ? 'poor' : 'fair';
      }
      
      // Build flags
      const flags: string[] = [];
      
      if (creditRating && creditRating.score < 600) {
        flags.push('LOW_CREDIT_SCORE');
      }
      
      if (applications.data.length > 3) {
        flags.push('MULTIPLE_RECENT_APPLICATIONS');
      }
      
      if (delinquentAccounts.length > 0) {
        flags.push('DELINQUENT_ACCOUNTS');
      }
      
      return {
        currentRiskLevel: creditRating?.rating || 'UNKNOWN',
        creditScore: creditRating?.score || 0,
        accountHealth,
        recentApplications: applications.data.length,
        flags
      };
    } catch (error) {
      logger.error('Get customer risk profile failed', { error, customerId });
      return {
        currentRiskLevel: 'UNKNOWN',
        creditScore: 0,
        accountHealth: 'poor',
        recentApplications: 0,
        flags: ['ERROR_FETCHING_DATA']
      };
    }
  }

  /**
   * Get mock customers for development/testing
   */
  private getMockCustomers(
    filters: SearchFilters,
    pagination?: PaginationParams
  ): PaginatedResponse<Consumer> {
    const mockCustomers: Consumer[] = [
      {
        id: 'cust-001',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@email.com',
        phone: '555-0101',
        address: {
          street1: '123 Main St',
          street2: '',
          city: 'Springfield',
          state: 'IL',
          zipCode: '62701',
          country: 'USA'
        },
        dateOfBirth: new Date('1985-03-15'),
        ssn: '***-**-1234',
        employmentStatus: 'EMPLOYED',
        annualIncome: 75000,
        createdAt: new Date('2020-01-15'),
        updatedAt: new Date('2023-11-20')
      },
      {
        id: 'cust-002',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@email.com',
        phone: '555-0102',
        address: {
          street1: '456 Oak Ave',
          street2: '',
          city: 'Chicago',
          state: 'IL',
          zipCode: '60601',
          country: 'USA'
        },
        dateOfBirth: new Date('1990-07-22'),
        ssn: '***-**-5678',
        employmentStatus: 'EMPLOYED',
        annualIncome: 95000,
        createdAt: new Date('2019-06-10'),
        updatedAt: new Date('2023-10-15')
      },
      {
        id: 'cust-003',
        firstName: 'Robert',
        lastName: 'Johnson',
        email: 'robert.j@email.com',
        phone: '555-0103',
        address: {
          street1: '789 Pine Rd',
          street2: '',
          city: 'Peoria',
          state: 'IL',
          zipCode: '61602',
          country: 'USA'
        },
        dateOfBirth: new Date('1978-11-30'),
        ssn: '***-**-9012',
        employmentStatus: 'SELF_EMPLOYED',
        annualIncome: 120000,
        createdAt: new Date('2018-03-20'),
        updatedAt: new Date('2023-09-05')
      },
      {
        id: 'cust-004',
        firstName: 'Maria',
        lastName: 'Garcia',
        email: 'maria.garcia@email.com',
        phone: '555-0104',
        address: {
          street1: '321 Elm St',
          street2: '',
          city: 'Rockford',
          state: 'IL',
          zipCode: '61101',
          country: 'USA'
        },
        dateOfBirth: new Date('1995-01-10'),
        ssn: '***-**-3456',
        employmentStatus: 'EMPLOYED',
        annualIncome: 55000,
        createdAt: new Date('2021-08-15'),
        updatedAt: new Date('2023-12-01')
      },
      {
        id: 'cust-005',
        firstName: 'William',
        lastName: 'Brown',
        email: 'william.brown@email.com',
        phone: '555-0105',
        address: {
          street1: '654 Maple Dr',
          street2: '',
          city: 'Aurora',
          state: 'IL',
          zipCode: '60506',
          country: 'USA'
        },
        dateOfBirth: new Date('1982-05-18'),
        ssn: '***-**-7890',
        employmentStatus: 'EMPLOYED',
        annualIncome: 85000,
        createdAt: new Date('2017-12-10'),
        updatedAt: new Date('2023-11-01')
      }
    ];

    // Filter customers based on search criteria
    let filtered = mockCustomers;
    
    if (filters.query) {
      const query = filters.query.toLowerCase();
      filtered = mockCustomers.filter(customer => {
        const fullName = `${customer.firstName} ${customer.lastName}`.toLowerCase();
        
        switch (filters.type) {
          case 'name':
            return fullName.includes(query);
          case 'email':
            return customer.email.toLowerCase().includes(query);
          case 'phone':
            return customer.phone.includes(query);
          case 'id':
            return customer.id.includes(query);
          default:
            // Search across all fields if no type specified
            return fullName.includes(query) ||
                   customer.email.toLowerCase().includes(query) ||
                   customer.phone.includes(query) ||
                   customer.id.includes(query);
        }
      });
    }

    // Apply pagination
    const page = pagination?.page || 1;
    const limit = pagination?.limit || pagination?.pageSize || 20;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedData = filtered.slice(startIndex, endIndex);

    return {
      data: paginatedData,
      total: filtered.length,
      page,
      limit,
      totalPages: Math.ceil(filtered.length / limit)
    };
  }
}

// Singleton instance
let customerServiceInstance: CustomerService | null = null;

export function getCustomerService(): CustomerService {
  if (!customerServiceInstance) {
    customerServiceInstance = new CustomerService();
  }
  return customerServiceInstance;
}