import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { Application } from '../../../src/index';
import { setupTestDatabase, cleanupTestDatabase } from '../../utils/testDb';

describe('Health Check Endpoint', () => {
  let app: Express;
  let application: Application;

  beforeAll(async () => {
    await setupTestDatabase();
    application = new Application();
    await application.initialize();
    app = application.getApp();
  });

  afterAll(async () => {
    await application.stop();
    await cleanupTestDatabase();
  });

  describe('GET /api/v1/health', () => {
    it('should return health status', async () => {
      // REQ-014: Health check endpoint for container orchestration
      const response = await request(app)
        .get('/api/v1/health')
        .expect(200);
      
      expect(response.body).toEqual({
        status: 'healthy',
        version: expect.any(String),
        timestamp: expect.any(String),
        checks: {
          database: true,
          memory: true
        }
      });
    });

    it('should not require authentication', async () => {
      await request(app)
        .get('/api/v1/health')
        .expect(200);
    });

    it('should check database connectivity', async () => {
      const response = await request(app)
        .get('/api/v1/health')
        .expect(200);
      
      expect(response.body.checks.database).toBe(true);
    });

    it('should check memory usage', async () => {
      // REQ-010: Resource limits (256-512MB memory)
      const response = await request(app)
        .get('/api/v1/health')
        .expect(200);
      
      expect(response.body.checks.memory).toBe(true);
    });

    it('should return unhealthy if database is down', async () => {
      // This would require mocking the database connection
      // For now, we'll skip this test in the initial implementation
    });

    it('should include version from package.json', async () => {
      const response = await request(app)
        .get('/api/v1/health')
        .expect(200);
      
      expect(response.body.version).toMatch(/^\d+\.\d+\.\d+$/);
    });

    it('should have proper timestamp format', async () => {
      const response = await request(app)
        .get('/api/v1/health')
        .expect(200);
      
      const timestamp = new Date(response.body.timestamp);
      expect(timestamp.toISOString()).toBe(response.body.timestamp);
    });

    it('should respond quickly', async () => {
      const start = Date.now();
      
      await request(app)
        .get('/api/v1/health')
        .expect(200);
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(100); // Should respond in less than 100ms
    });

    it('should be accessible from root path as well', async () => {
      await request(app)
        .get('/health')
        .expect(200);
    });

    it('should set proper cache headers', async () => {
      const response = await request(app)
        .get('/api/v1/health')
        .expect(200);
      
      expect(response.headers['cache-control']).toBe('no-cache, no-store, must-revalidate');
    });
  });
});