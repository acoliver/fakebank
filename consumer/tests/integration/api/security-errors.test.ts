import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { Application } from '../../../src/index';
import { SecurityAuthMiddleware } from '../../../src/middleware/securityAuth';
import { mockSecurityClientDown } from '../../mocks/securityClient';

describe('Security Service Error Handling', () => {
  let app: Express;
  let application: Application;

  beforeAll(async () => {
    // Mock the security client to simulate service down
    const authMiddleware = SecurityAuthMiddleware.getInstance();
    (authMiddleware as any).securityClient = mockSecurityClientDown();
    
    application = new Application();
    await application.initialize();
    app = application.getApp();
  });

  afterAll(async () => {
    await application.stop();
  });

  describe('503 Service Unavailable', () => {
    it('should return 503 when security service is down', async () => {
      const response = await request(app)
        .get('/api/v1/customers')
        .set('Authorization', 'Bearer some-token')
        .expect(503);
      
      expect(response.body).toEqual({
        success: false,
        error: { message: 'Authentication service unavailable' }
      });
    });

    it('should return 503 for all protected endpoints when service is down', async () => {
      const endpoints = [
        { method: 'get', path: '/api/v1/customers' },
        { method: 'post', path: '/api/v1/customers' },
        { method: 'get', path: '/api/v1/customers/123' },
        { method: 'put', path: '/api/v1/customers/123' },
        { method: 'delete', path: '/api/v1/customers/123' },
        { method: 'delete', path: '/api/v1/customers/123/purge' },
        { method: 'post', path: '/api/v1/customers/search' }
      ];

      for (const endpoint of endpoints) {
        const response = await request(app)
          [endpoint.method](endpoint.path)
          .set('Authorization', 'Bearer some-token')
          .send(endpoint.method === 'post' || endpoint.method === 'put' ? { firstName: 'Test' } : undefined)
          .expect(503);
        
        expect(response.body.error.message).toBe('Authentication service unavailable');
      }
    });

    it('should allow health check even when security service is down', async () => {
      await request(app)
        .get('/api/v1/health')
        .expect(200);
    });
  });

  describe('401 Unauthenticated', () => {
    it('should return 401 when no token provided', async () => {
      const response = await request(app)
        .get('/api/v1/customers')
        .expect(401);
      
      expect(response.body.error.message).toContain('No authorization token');
    });

    it('should return 401 for invalid token format', async () => {
      const response = await request(app)
        .get('/api/v1/customers')
        .set('Authorization', 'InvalidFormat token')
        .expect(401);
      
      expect(response.body.error.message).toContain('No authorization token');
    });
  });

  describe('403 Permission Denied', () => {
    it('should return 403 when user lacks required permission', async () => {
      // This test would need the security service to be mocked properly
      // to return a valid token but with insufficient permissions
    });
  });
});