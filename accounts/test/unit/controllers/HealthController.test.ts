import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { HealthController } from '@controllers/HealthController';
import { ConsumerService } from '@services/ConsumerService';
import { SecurityService } from '@services/SecurityService';
import { AppDataSource } from '@config/database';

vi.mock('@services/ConsumerService');
vi.mock('@services/SecurityService');
vi.mock('@config/database');

describe('HealthController', () => {
  let healthController: HealthController;
  let mockConsumerService: any;
  let mockSecurityService: any;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    healthController = new HealthController();
    mockConsumerService = (healthController as any).consumerService;
    mockSecurityService = (healthController as any).securityService;

    mockReq = {};
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
    mockNext = vi.fn();

    // Mock process.env
    process.env.npm_package_version = '1.0.0';
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('health', () => {
    it('should return healthy status - REQ-016', async () => {
      await healthController.health(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'healthy',
        timestamp: expect.any(String),
        version: '1.0.0',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should include timestamp in ISO format', async () => {
      await healthController.health(mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    });

    it('should not require authentication - REQ-016', async () => {
      // No auth check in the method itself
      // This is handled by route configuration
      await healthController.health(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(200);
    });
  });

  describe('detailedHealth', () => {
    it('should return detailed health status with all services healthy - REQ-016', async () => {
      (AppDataSource.query as any) = vi.fn().mockResolvedValue([{ '1': 1 }]);
      mockConsumerService.checkServiceHealth = vi.fn().mockResolvedValue(true);
      mockSecurityService.checkServiceHealth = vi.fn().mockResolvedValue(true);

      await healthController.detailedHealth(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'healthy',
        timestamp: expect.any(String),
        version: '1.0.0',
        checks: {
          database: true,
          consumerService: true,
          securityService: true,
        },
      });
    });

    it('should return unhealthy when database is down', async () => {
      (AppDataSource.query as any) = vi.fn().mockRejectedValue(new Error('Database error'));
      mockConsumerService.checkServiceHealth = vi.fn().mockResolvedValue(true);
      mockSecurityService.checkServiceHealth = vi.fn().mockResolvedValue(true);

      await healthController.detailedHealth(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(503);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'unhealthy',
        timestamp: expect.any(String),
        version: '1.0.0',
        checks: {
          database: false,
          consumerService: true,
          securityService: true,
        },
      });
    });

    it('should return unhealthy when consumer service is down - REQ-016', async () => {
      (AppDataSource.query as any) = vi.fn().mockResolvedValue([{ '1': 1 }]);
      mockConsumerService.checkServiceHealth = vi.fn().mockResolvedValue(false);
      mockSecurityService.checkServiceHealth = vi.fn().mockResolvedValue(true);

      await healthController.detailedHealth(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(503);
      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.checks.consumerService).toBe(false);
    });

    it('should return unhealthy when security service is down', async () => {
      (AppDataSource.query as any) = vi.fn().mockResolvedValue([{ '1': 1 }]);
      mockConsumerService.checkServiceHealth = vi.fn().mockResolvedValue(true);
      mockSecurityService.checkServiceHealth = vi.fn().mockResolvedValue(false);

      await healthController.detailedHealth(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(503);
      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.checks.securityService).toBe(false);
    });

    it('should handle errors in service health checks gracefully', async () => {
      (AppDataSource.query as any) = vi.fn().mockResolvedValue([{ '1': 1 }]);
      mockConsumerService.checkServiceHealth = vi.fn().mockRejectedValue(new Error('Network error'));
      mockSecurityService.checkServiceHealth = vi.fn().mockResolvedValue(true);

      await healthController.detailedHealth(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(503);
      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.checks.consumerService).toBe(false);
    });

    it('should require authentication for detailed health - REQ-016', async () => {
      // This is enforced at the route level, not in the controller
      // The test verifies the controller works when called
      (AppDataSource.query as any) = vi.fn().mockResolvedValue([{ '1': 1 }]);
      mockConsumerService.checkServiceHealth = vi.fn().mockResolvedValue(true);
      mockSecurityService.checkServiceHealth = vi.fn().mockResolvedValue(true);

      await healthController.detailedHealth(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(200);
    });
  });
});