import type { Request, Response, NextFunction } from 'express';
import type { HealthCheckResponse } from '@shared/types';
import { getDataSource } from '@utils/database';
import { logger } from '@utils/logger';
import fs from 'fs/promises';
import path from 'path';

export class HealthController {
  public async check(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const [databaseHealthy, memoryHealthy] = await Promise.all([
        this.checkDatabase(),
        Promise.resolve(this.checkMemoryUsage())
      ]);
      
      const response: HealthCheckResponse = {
        status: databaseHealthy && memoryHealthy ? 'healthy' : 'unhealthy',
        version: await this.getVersion(),
        timestamp: new Date().toISOString(),
        checks: {
          database: databaseHealthy,
          memory: memoryHealthy
        }
      };
      
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  private async checkDatabase(): Promise<boolean> {
    try {
      const dataSource = getDataSource();
      await dataSource.query('SELECT 1');
      return true;
    } catch (error) {
      logger.error('Database health check failed', { error });
      return false;
    }
  }

  private checkMemoryUsage(): boolean {
    const usage = process.memoryUsage();
    const heapUsedMB = usage.heapUsed / 1024 / 1024;
    const maxHeapMB = 512; // REQ-010: 256-512MB memory limit
    
    const isHealthy = heapUsedMB < maxHeapMB;
    
    if (!isHealthy) {
      logger.warn('Memory usage high', { 
        heapUsedMB, 
        maxHeapMB,
        rss: usage.rss / 1024 / 1024
      });
    }
    
    return isHealthy;
  }

  private async getVersion(): Promise<string> {
    try {
      const packageJsonPath = path.join(process.cwd(), 'package.json');
      const packageJson = await fs.readFile(packageJsonPath, 'utf-8');
      const pkg = JSON.parse(packageJson);
      return pkg.version || '1.0.0';
    } catch (error) {
      logger.error('Failed to read package.json', { error });
      return '1.0.0';
    }
  }
}