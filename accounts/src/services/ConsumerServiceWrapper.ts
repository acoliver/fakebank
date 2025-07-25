import { config } from '@config/index';
import { ServiceUnavailableError } from '@utils/errors';
import { logger } from '@utils/logger';

interface ConsumerData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  // Add other fields as needed
}

/**
 * Wrapper for Consumer service client
 * This should be replaced with @fakebank/customer-client when available
 */
export class ConsumerClient {
  private baseUrl: string;
  private timeout: number;

  constructor(options: { baseUrl: string; timeout: number }) {
    this.baseUrl = options.baseUrl;
    this.timeout = options.timeout;
  }

  public async getConsumerById(consumerId: string): Promise<ConsumerData> {
    logger.info('Getting consumer by ID', { consumerId });
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);
      
      const response = await fetch(`${this.baseUrl}/api/v1/consumers/${consumerId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Consumer not found');
        }
        throw new ServiceUnavailableError('Consumer');
      }
      
      const consumer = await response.json() as ConsumerData;
      logger.info('Consumer retrieved successfully', { consumerId });
      return consumer;
      
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        logger.error('Consumer service request timeout');
        throw new ServiceUnavailableError('Consumer');
      }
      logger.error('Error getting consumer', { error, consumerId });
      throw error;
    }
  }

  public async searchConsumersByName(name: string): Promise<ConsumerData[]> {
    logger.info('Searching consumers by name', { name });
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);
      
      const response = await fetch(`${this.baseUrl}/api/v1/consumers/search?name=${encodeURIComponent(name)}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new ServiceUnavailableError('Consumer');
      }
      
      const consumers = await response.json() as ConsumerData[];
      logger.info('Consumer search completed', { name, count: consumers.length });
      return consumers;
      
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        logger.error('Consumer service request timeout');
        throw new ServiceUnavailableError('Consumer');
      }
      logger.error('Error searching consumers', { error, name });
      throw error;
    }
  }

  public async checkHealth(): Promise<{ status: string }> {
    logger.info('Checking consumer service health');
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch(`${this.baseUrl}/api/v1/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error('Health check failed');
      }
      
      return { status: 'ok' };
      
    } catch (error) {
      logger.error('Consumer service health check failed', { error });
      throw error;
    }
  }
}