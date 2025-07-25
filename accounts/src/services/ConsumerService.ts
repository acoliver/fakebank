import { ConsumerClient } from './ConsumerServiceWrapper';
import { config } from '@config/index';
import { ServiceUnavailableError } from '@utils/errors';
import { logger } from '@utils/logger';

// TODO: Replace ConsumerClient with @fakebank/customer-client when available
// import { CustomerClient } from '@fakebank/customer-client';

export class ConsumerService {
  private client: ConsumerClient;

  constructor() {
    this.client = new ConsumerClient({
      baseUrl: config.services.consumer.baseUrl,
      timeout: config.services.consumer.timeout,
    });
  }

  public async verifyConsumerExists(consumerId: string): Promise<boolean> {
    logger.info('Verifying consumer exists', { consumerId });
    
    try {
      await this.client.getConsumerById(consumerId);
      logger.info('Consumer verification successful', { consumerId });
      return true;
    } catch (error) {
      if (error instanceof Error && error.message === 'Consumer not found') {
        logger.warn('Consumer not found', { consumerId });
        return false;
      }
      logger.error('Error verifying consumer', { error, consumerId });
      throw error;
    }
  }

  public async getConsumerById(consumerId: string): Promise<any> {
    logger.info('Getting consumer details', { consumerId });
    
    try {
      const consumer = await this.client.getConsumerById(consumerId);
      logger.info('Consumer details retrieved', { consumerId });
      return consumer;
    } catch (error) {
      logger.error('Error getting consumer details', { error, consumerId });
      throw error;
    }
  }

  public async searchConsumersByName(name: string): Promise<any[]> {
    logger.info('Searching consumers by name', { name });
    
    try {
      const consumers = await this.client.searchConsumersByName(name);
      logger.info('Consumer search completed', { name, count: consumers.length });
      return consumers;
    } catch (error) {
      logger.error('Error searching consumers', { error, name });
      throw error;
    }
  }

  public async checkServiceHealth(): Promise<boolean> {
    logger.info('Checking consumer service health');
    
    try {
      const health = await this.client.checkHealth();
      const isHealthy = health.status === 'ok';
      logger.info('Consumer service health check result', { isHealthy });
      return isHealthy;
    } catch (error) {
      logger.error('Consumer service health check failed', { error });
      return false;
    }
  }

  public async initialize(): Promise<void> {
    logger.info('Initializing consumer service connection');
    const isHealthy = await this.checkServiceHealth();
    if (!isHealthy) {
      throw new ServiceUnavailableError('Consumer');
    }
    logger.info('Consumer service connection established');
  }
}