import { Request, Response } from 'express';
import { DataSource } from 'typeorm';
import { logger } from '@utils/logger';

export class HealthController {
  private dataSource: DataSource;

  constructor(dataSource: DataSource) {
    this.dataSource = dataSource;
  }

  public health(_req: Request, res: Response): void {
    try {
      const isDbConnected = this.dataSource.isInitialized;
      
      if (isDbConnected) {
        res.json({
          status: 'healthy',
          service: 'credit-rating-service',
          database: 'connected',
          timestamp: new Date().toISOString()
        });
      } else {
        res.status(503).json({
          status: 'unhealthy',
          service: 'credit-rating-service',
          database: 'disconnected',
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      logger.error('Health check failed', error);
      res.status(503).json({
        status: 'unhealthy',
        service: 'credit-rating-service',
        database: 'error',
        timestamp: new Date().toISOString()
      });
    }
  }
}