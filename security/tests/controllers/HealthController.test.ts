import { describe, it, expect, vi } from 'vitest';
import { Request, Response } from 'express';
import { HealthController } from '@controllers/HealthController.js';

describe('HealthController', () => {
  let healthController: HealthController;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;

  beforeEach(() => {
    healthController = new HealthController();
    mockReq = {};
    mockRes = {
      json: vi.fn()
    };
  });

  describe('health', () => {
    it('should return healthy status [REQ-014]', () => {
      healthController.health(mockReq as Request, mockRes as Response);

      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'healthy',
        service: 'security',
        timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
      });
    });

    it('should include service name', () => {
      healthController.health(mockReq as Request, mockRes as Response);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.service).toBe('security');
    });

    it('should include ISO timestamp', () => {
      const beforeTime = new Date().toISOString();
      
      healthController.health(mockReq as Request, mockRes as Response);
      
      const response = (mockRes.json as any).mock.calls[0][0];
      const afterTime = new Date().toISOString();
      
      expect(new Date(response.timestamp).getTime()).toBeGreaterThanOrEqual(new Date(beforeTime).getTime());
      expect(new Date(response.timestamp).getTime()).toBeLessThanOrEqual(new Date(afterTime).getTime());
    });
  });
});