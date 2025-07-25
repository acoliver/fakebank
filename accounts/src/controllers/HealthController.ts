import { Request, Response, NextFunction } from 'express';
import { HealthCheckResponse } from '@app-types/index';
import { AppDataSource } from '@config/database';
import { ConsumerService } from '@services/ConsumerService';
import { SecurityService } from '@services/SecurityService';
import { logger } from '@utils/logger';
import { config } from '@config/index';
import * as packageJson from '../../package.json';

export class HealthController {
  private consumerService: ConsumerService;
  private securityService: SecurityService;
  private readonly version: string;

  constructor() {
    this.consumerService = new ConsumerService();
    this.securityService = new SecurityService();
    this.version = packageJson.version || '1.0.0';
  }

  public async health(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const response: HealthCheckResponse = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: this.version,
      };

      logger.debug('Health check requested', { response });
      res.status(200).json(response);
    } catch (error) {
      logger.error('Error in health check', error);
      next(error);
    }
  }

  public async detailedHealth(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      logger.debug('Detailed health check requested');
      
      const checks = {
        database: false,
        consumerService: false,
        securityService: false,
      };

      // Check database health
      try {
        const startTime = Date.now();
        await AppDataSource.query('SELECT 1 as result');
        const responseTime = Date.now() - startTime;
        checks.database = true;
        logger.debug('Database health check passed', { responseTimeMs: responseTime });
      } catch (error) {
        logger.error('Database health check failed', { error });
        checks.database = false;
      }

      // Check consumer service health
      try {
        const startTime = Date.now();
        checks.consumerService = await this.consumerService.checkServiceHealth();
        const responseTime = Date.now() - startTime;
        logger.debug('Consumer service health check result', { 
          healthy: checks.consumerService, 
          responseTimeMs: responseTime 
        });
      } catch (error) {
        logger.error('Consumer service health check failed', { error });
        checks.consumerService = false;
      }

      // Check security service health
      try {
        const startTime = Date.now();
        checks.securityService = await this.securityService.checkServiceHealth();
        const responseTime = Date.now() - startTime;
        logger.debug('Security service health check result', { 
          healthy: checks.securityService, 
          responseTimeMs: responseTime 
        });
      } catch (error) {
        logger.error('Security service health check failed', { error });
        checks.securityService = false;
      }

      const allHealthy = Object.values(checks).every(check => check === true);

      const response: HealthCheckResponse = {
        status: allHealthy ? 'healthy' : 'unhealthy',
        timestamp: new Date().toISOString(),
        version: this.version,
        checks,
      };

      const statusCode = allHealthy ? 200 : 503;
      
      logger.info('Detailed health check completed', { 
        status: response.status, 
        checks,
        statusCode 
      });

      res.status(statusCode).json(response);
    } catch (error) {
      logger.error('Unexpected error in detailed health check', error);
      
      // Return a 503 with error details if something goes wrong
      const errorResponse: HealthCheckResponse = {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        version: this.version,
        checks: {
          database: false,
          consumerService: false,
          securityService: false,
        },
      };
      
      res.status(503).json(errorResponse);
    }
  }
}