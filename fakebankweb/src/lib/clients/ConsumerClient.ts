import { CustomerClient } from '@fakebank/customer-client';
import { env } from '@lib/env';
import { logger } from '@utils/logger';
import { BaseError, NotFoundError } from '@utils/errors';
import type { 
  Consumer,
  ConsumerSearchRequest,
  PaginatedResponse,
  PaginationParams
} from '@/types';

/**
 * Client wrapper for Consumer Service API
 */
export class ConsumerClient {
  private client: any;

  constructor(baseUrl?: string) {
    this.client = new CustomerClient({
      baseUrl: baseUrl || env.CONSUMER_SERVICE_URL,
      apiKey: env.SERVICE_API_KEY || 'development-api-key'
    });
  }

  /**
   * Get consumer by ID
   */
  async getConsumer(token: string, consumerId: string): Promise<Consumer> {
    try {
      // Check if mock data is enabled
      if (env.ENABLE_MOCK_DATA === 'true') {
        const mockConsumers = this.getMockConsumers();
        const consumer = mockConsumers.find(c => c.id === consumerId);
        if (consumer) {
          return consumer;
        }
        throw new NotFoundError('Consumer not found');
      }
      
      // Note: CustomerClient uses API key auth, not bearer tokens
      const customer = await this.client.getCustomer(consumerId);
      return this.mapCustomerToConsumer(customer);
    } catch (error) {
      logger.error('Get consumer failed', { error, consumerId });
      if (error instanceof Error && error.message.includes('not found')) {
        throw new NotFoundError('Consumer not found');
      }
      
      // Fallback to mock data if enabled
      if (env.ENABLE_MOCK_DATA === 'true') {
        const mockConsumers = this.getMockConsumers();
        const consumer = mockConsumers.find(c => c.id === consumerId);
        if (consumer) {
          return consumer;
        }
      }
      
      throw new BaseError('Failed to get consumer', 'GET_CONSUMER_FAILED', 500, error as Error);
    }
  }

  /**
   * Search consumers
   */
  async searchConsumers(
    token: string,
    request: ConsumerSearchRequest,
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<Consumer>> {
    try {
      const searchCriteria: any = {
        limit: pagination?.pageSize || 20,
        offset: ((pagination?.page || 1) - 1) * (pagination?.pageSize || 20)
      };
      
      if (request.name) {
        searchCriteria.searchTerm = request.name;
      }
      if (request.email) {
        searchCriteria.email = request.email;
      }
      if (request.phone) {
        searchCriteria.phoneNumber = request.phone;
      }
      if (request.id) {
        // Direct ID search
        const consumer = await this.getConsumer(token, request.id);
        return {
          data: [consumer],
          total: 1,
          page: 1,
          limit: 1,
          totalPages: 1
        };
      }
      
      const response = await this.client.searchCustomers(searchCriteria);
      
      return {
        data: response.data.map(customer => this.mapCustomerToConsumer(customer)),
        total: response.total,
        page: Math.floor(response.offset / response.limit) + 1,
        limit: response.limit,
        totalPages: Math.ceil(response.total / response.limit)
      };
    } catch (error) {
      logger.error('Search consumers failed', { error, request });
      throw new BaseError('Failed to search consumers', 'SEARCH_CONSUMERS_FAILED', 500, error as Error);
    }
  }

  /**
   * Create a new consumer
   */
  async createConsumer(token: string, consumer: Partial<Consumer>): Promise<Consumer> {
    try {
      const createRequest: any = {
        firstName: consumer.firstName!,
        lastName: consumer.lastName!,
        email: consumer.email!,
        phoneNumber: consumer.phone!,
        address: consumer.address ? {
          street: consumer.address.street1,
          city: consumer.address.city,
          state: consumer.address.state,
          postalCode: consumer.address.zipCode,
          country: consumer.address.country || 'US'
        } : undefined
      };
      
      if (consumer.dateOfBirth) {
        createRequest.dateOfBirth = consumer.dateOfBirth.toISOString().split('T')[0];
      }
      if (consumer.ssn) {
        createRequest.socialSecurityNumber = consumer.ssn;
      }
      
      const created = await this.client.createCustomer(createRequest);
      return this.mapCustomerToConsumer(created);
    } catch (error) {
      logger.error('Create consumer failed', { error });
      throw new BaseError('Failed to create consumer', 'CREATE_CONSUMER_FAILED', 500, error as Error);
    }
  }

  /**
   * Update consumer information
   */
  async updateConsumer(
    token: string, 
    consumerId: string, 
    updates: Partial<Consumer>
  ): Promise<Consumer> {
    try {
      const updateRequest: any = {};
      
      if (updates.firstName) updateRequest.firstName = updates.firstName;
      if (updates.lastName) updateRequest.lastName = updates.lastName;
      if (updates.email) updateRequest.email = updates.email;
      if (updates.phone) updateRequest.phoneNumber = updates.phone;
      if (updates.address) {
        updateRequest.address = {
          street: updates.address.street1,
          city: updates.address.city,
          state: updates.address.state,
          postalCode: updates.address.zipCode,
          country: updates.address.country || 'US'
        };
      }
      
      const updated = await this.client.updateCustomer(consumerId, updateRequest);
      return this.mapCustomerToConsumer(updated);
    } catch (error) {
      logger.error('Update consumer failed', { error, consumerId });
      throw new BaseError('Failed to update consumer', 'UPDATE_CONSUMER_FAILED', 500, error as Error);
    }
  }

  /**
   * Delete consumer (soft delete)
   */
  async deleteConsumer(token: string, consumerId: string): Promise<void> {
    try {
      await this.client.deleteCustomer(consumerId);
    } catch (error) {
      logger.error('Delete consumer failed', { error, consumerId });
      throw new BaseError('Failed to delete consumer', 'DELETE_CONSUMER_FAILED', 500, error as Error);
    }
  }

  /**
   * Get consumers by name (partial match)
   */
  async getConsumersByName(
    token: string, 
    name: string,
    pagination?: PaginationParams
  ): Promise<PaginatedResponse<Consumer>> {
    return this.searchConsumers(token, { name }, pagination);
  }

  /**
   * Get consumer by email
   */
  async getConsumerByEmail(token: string, email: string): Promise<Consumer | null> {
    try {
      const result = await this.searchConsumers(token, { email });
      return result.data.length > 0 ? result.data[0] : null;
    } catch (error) {
      logger.error('Get consumer by email failed', { error, email });
      return null;
    }
  }

  /**
   * Get consumer by phone
   */
  async getConsumerByPhone(token: string, phone: string): Promise<Consumer | null> {
    try {
      const result = await this.searchConsumers(token, { phone });
      return result.data.length > 0 ? result.data[0] : null;
    } catch (error) {
      logger.error('Get consumer by phone failed', { error, phone });
      return null;
    }
  }

  /**
   * Verify consumer identity
   */
  async verifyConsumerIdentity(
    token: string,
    consumerId: string,
    verificationData: {
      ssn?: string;
      dateOfBirth?: string;
    }
  ): Promise<boolean> {
    try {
      const consumer = await this.getConsumer(token, consumerId);
      
      // Simple verification - in production this would be more sophisticated
      let verified = true;
      
      if (verificationData.ssn && consumer.ssn) {
        // Compare last 4 digits
        const consumerLast4 = consumer.ssn.slice(-4);
        const providedLast4 = verificationData.ssn.slice(-4);
        verified = verified && consumerLast4 === providedLast4;
      }
      
      if (verificationData.dateOfBirth && consumer.dateOfBirth) {
        const consumerDob = new Date(consumer.dateOfBirth).toISOString().split('T')[0];
        const providedDob = new Date(verificationData.dateOfBirth).toISOString().split('T')[0];
        verified = verified && consumerDob === providedDob;
      }
      
      return verified;
    } catch (error) {
      logger.error('Verify consumer identity failed', { error, consumerId });
      return false;
    }
  }

  /**
   * Get consumer statistics
   */
  async getConsumerStats(token: string): Promise<{
    totalConsumers: number;
    activeConsumers: number;
    newConsumersThisMonth: number;
  }> {
    try {
      // Get total consumers
      const allConsumers = await this.client.listCustomers(1, 0);
      const totalConsumers = allConsumers.total;
      
      // For demo purposes, calculate some fake stats
      const activeConsumers = Math.floor(totalConsumers * 0.85);
      const newConsumersThisMonth = Math.floor(totalConsumers * 0.05);
      
      return {
        totalConsumers,
        activeConsumers,
        newConsumersThisMonth
      };
    } catch (error) {
      logger.error('Get consumer stats failed', { error });
      return {
        totalConsumers: 0,
        activeConsumers: 0,
        newConsumersThisMonth: 0
      };
    }
  }

  /**
   * Map customer response to consumer type
   */
  private mapCustomerToConsumer(customer: any): Consumer {
    return {
      id: customer.id,
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      phone: customer.phoneNumber,
      dateOfBirth: customer.dateOfBirth ? new Date(customer.dateOfBirth) : undefined,
      ssn: customer.socialSecurityNumber,
      address: customer.address ? {
        street1: customer.address.street,
        street2: customer.address.street2,
        city: customer.address.city,
        state: customer.address.state,
        zipCode: customer.address.postalCode,
        country: customer.address.country
      } : undefined,
      employmentStatus: this.mapEmploymentStatus(customer.occupation),
      annualIncome: customer.annualIncome,
      createdAt: new Date(customer.createdAt),
      updatedAt: new Date(customer.updatedAt)
    };
  }

  /**
   * Map occupation to employment status
   */
  private mapEmploymentStatus(occupation?: string): Consumer['employmentStatus'] {
    if (!occupation) return 'UNEMPLOYED';
    const lower = occupation.toLowerCase();
    if (lower.includes('self') || lower.includes('freelance')) return 'SELF_EMPLOYED';
    if (lower.includes('retired')) return 'RETIRED';
    if (lower.includes('unemployed') || lower.includes('none')) return 'UNEMPLOYED';
    return 'EMPLOYED';
  }
}