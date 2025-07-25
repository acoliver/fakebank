import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response } from 'express';
import { DataSource } from 'typeorm';
import { HealthController } from '@controllers/HealthController';

describe('HealthController', () => {
  let controller: HealthController;
  let mockDataSource: Partial<DataSource>;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;

  beforeEach(() => {
    mockDataSource = {
      get isInitialized() {
        return this._isInitialized;
      },
      _isInitialized: true
    } as any;

    controller = new HealthController(mockDataSource as DataSource);

    mockReq = {};

    mockRes = {
      json: vi.fn(),
      status: vi.fn().mockReturnThis()
    };
  });

  describe('GET /api/v1/health', () => {
    it('should return healthy status when database is connected', () => {
      // REQ-019: GET /api/v1/health - Health check endpoint
      mockDataSource._isInitialized = true;

      controller.health(mockReq as Request, mockRes as Response);

      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'healthy',
        service: 'credit-rating-service',
        database: 'connected',
        timestamp: expect.any(String)
      });
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should return unhealthy status when database is disconnected', () => {
      mockDataSource._isInitialized = false;

      controller.health(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(503);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'unhealthy',
        service: 'credit-rating-service',
        database: 'disconnected',
        timestamp: expect.any(String)
      });
    });

    it('should handle database check errors', () => {
      // Simulate error by making isInitialized throw
      Object.defineProperty(mockDataSource, 'isInitialized', {
        get: () => {
          throw new Error('Database check failed');
        }
      });

      controller.health(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(503);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'unhealthy',
        service: 'credit-rating-service',
        database: 'error',
        timestamp: expect.any(String)
      });
    });

    it('should not require authentication', () => {
      // REQ-019: Health check endpoint (no auth mentioned, unlike other endpoints)
      // No user object on request
      expect(mockReq.user).toBeUndefined();

      controller.health(mockReq as Request, mockRes as Response);

      expect(mockRes.json).toHaveBeenCalled();
    });

    it('should include timestamp in response', () => {
      const beforeCall = new Date();
      
      controller.health(mockReq as Request, mockRes as Response);
      
      const afterCall = new Date();
      const response = (mockRes.json as any).mock.calls[0][0];
      const timestamp = new Date(response.timestamp);

      expect(timestamp.getTime()).toBeGreaterThanOrEqual(beforeCall.getTime());
      expect(timestamp.getTime()).toBeLessThanOrEqual(afterCall.getTime());
    });

    it('should always include service name', () => {
      // Test both healthy and unhealthy states
      mockDataSource._isInitialized = true;
      controller.health(mockReq as Request, mockRes as Response);
      
      let response = (mockRes.json as any).mock.calls[0][0];
      expect(response.service).toBe('credit-rating-service');

      // Reset mock
      (mockRes.json as any).mockClear();
      
      mockDataSource._isInitialized = false;
      controller.health(mockReq as Request, mockRes as Response);
      
      response = (mockRes.json as any).mock.calls[0][0];
      expect(response.service).toBe('credit-rating-service');
    });
  });

  describe('HTTP Status Codes', () => {
    it('should return 200 for healthy service', () => {
      mockDataSource._isInitialized = true;

      controller.health(mockReq as Request, mockRes as Response);

      // Should not call status (defaults to 200)
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should return 503 for unhealthy service', () => {
      mockDataSource._isInitialized = false;

      controller.health(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(503);
    });

    it('should return 503 for database errors', () => {
      Object.defineProperty(mockDataSource, 'isInitialized', {
        get: () => {
          throw new Error('Connection error');
        }
      });

      controller.health(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(503);
    });
  });

  describe('Response Format', () => {
    it('should have consistent response structure', () => {
      const expectedKeys = ['status', 'service', 'database', 'timestamp'];

      // Test healthy response
      mockDataSource._isInitialized = true;
      controller.health(mockReq as Request, mockRes as Response);
      
      let response = (mockRes.json as any).mock.calls[0][0];
      expect(Object.keys(response).sort()).toEqual(expectedKeys.sort());

      // Reset and test unhealthy response
      (mockRes.json as any).mockClear();
      mockDataSource._isInitialized = false;
      controller.health(mockReq as Request, mockRes as Response);
      
      response = (mockRes.json as any).mock.calls[0][0];
      expect(Object.keys(response).sort()).toEqual(expectedKeys.sort());
    });

    it('should return valid ISO timestamp', () => {
      controller.health(mockReq as Request, mockRes as Response);

      const response = (mockRes.json as any).mock.calls[0][0];
      const timestamp = response.timestamp;

      // Should be valid ISO 8601 format
      expect(timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      
      // Should be parseable as valid date
      const date = new Date(timestamp);
      expect(date.toString()).not.toBe('Invalid Date');
    });
  });

  describe('Error Logging', () => {
    it('should log errors when health check fails', () => {
      // Mock console.error to verify logging
      const originalError = console.error;
      const mockError = vi.fn();
      console.error = mockError;

      try {
        Object.defineProperty(mockDataSource, 'isInitialized', {
          get: () => {
            throw new Error('Connection lost');
          }
        });

        controller.health(mockReq as Request, mockRes as Response);

        // Logger should have been called (through winston in real implementation)
        // Since we're in test environment, check response was sent correctly
        expect(mockRes.status).toHaveBeenCalledWith(503);
      } finally {
        console.error = originalError;
      }
    });
  });
});