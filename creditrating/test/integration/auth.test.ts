import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { Application } from 'express';
import { DataSource } from 'typeorm';
import { SecurityClient } from '@fakebank/security-client';
import { createApp } from '@app';
import { Consumer } from '@models/Consumer';
import { Account } from '@models/Account';
import { PublicRecord } from '@models/PublicRecord';
import { Inquiry } from '@models/Inquiry';
import { Employment } from '@models/Employment';

describe('Authentication Flow Integration Tests', () => {
  let app: Application;
  let dataSource: DataSource;
  let mockSecurityClient: any;

  beforeEach(async () => {
    // Setup in-memory database
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      entities: [Consumer, Account, PublicRecord, Inquiry, Employment]
    });
    await dataSource.initialize();

    // Mock security client
    mockSecurityClient = {
      verifyToken: vi.fn()
    };

    // Create app with mocked dependencies
    app = createApp(dataSource, mockSecurityClient as SecurityClient);
  });

  afterEach(async () => {
    await dataSource.destroy();
  });

  describe('JWT Token Validation', () => {
    it('should accept valid JWT tokens', async () => {
      // REQ-001: Service must authenticate bank officials using JWT tokens from the security service
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'validuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer valid-jwt-token')
        .send({ firstName: 'Test' });

      expect(response.status).not.toBe(401);
      expect(mockSecurityClient.verifyToken).toHaveBeenCalledWith('valid-jwt-token');
    });

    it('should reject expired tokens', async () => {
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: false,
        error: 'Token expired',
        user: null
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer expired-token')
        .send({ firstName: 'Test' });

      expect(response.status).toBe(401);
      expect(response.body.error.type).toBe('AuthenticationError');
    });

    it('should reject malformed tokens', async () => {
      mockSecurityClient.verifyToken.mockRejectedValue(new Error('Invalid token format'));

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer malformed.token.here')
        .send({ firstName: 'Test' });

      expect(response.status).toBe(401);
    });

    it('should reject requests without authorization header', async () => {
      // REQ-020: All endpoints except health check require valid JWT authentication
      const response = await request(app)
        .post('/api/v1/search')
        .send({ firstName: 'Test' });

      expect(response.status).toBe(401);
      expect(response.body.error.message).toContain('authorization header');
    });

    it('should reject requests with invalid authorization format', async () => {
      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Basic dXNlcjpwYXNz') // Basic auth instead of Bearer
        .send({ firstName: 'Test' });

      expect(response.status).toBe(401);
    });
  });

  describe('Role-Based Access Control', () => {
    it('should allow CUSTOMER_SERVICE role to access all endpoints', async () => {
      // REQ-002: Only CUSTOMER_SERVICE, BRANCH_MANAGER, and SUPERVISOR roles can perform credit checks
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'csuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      // Test search
      let response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer valid-token')
        .send({ firstName: 'Test' });
      expect(response.status).not.toBe(403);

      // Test soft pull
      response = await request(app)
        .post('/api/v1/credit-report/soft')
        .set('Authorization', 'Bearer valid-token')
        .send({ ssn: '123-45-6789' });
      expect(response.status).not.toBe(403);

      // Test hard pull
      response = await request(app)
        .post('/api/v1/credit-report/hard')
        .set('Authorization', 'Bearer valid-token')
        .send({ ssn: '123-45-6789' });
      expect(response.status).not.toBe(403);
    });

    it('should allow BRANCH_MANAGER role to access all endpoints', async () => {
      // REQ-002: BRANCH_MANAGER role allowed
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user456',
          username: 'manager',
          role: 'BRANCH_MANAGER',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer manager-token')
        .send({ firstName: 'Test' });

      expect(response.status).not.toBe(403);
    });

    it('should allow SUPERVISOR role to access all endpoints', async () => {
      // REQ-002: SUPERVISOR role allowed
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user789',
          username: 'supervisor',
          role: 'SUPERVISOR',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer supervisor-token')
        .send({ firstName: 'Test' });

      expect(response.status).not.toBe(403);
    });

    it('should deny INFORMATION role access', async () => {
      // REQ-002: INFORMATION role not allowed
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user999',
          username: 'infouser',
          role: 'INFORMATION',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer info-token')
        .send({ firstName: 'Test' });

      expect(response.status).toBe(403);
      expect(response.body.error.type).toBe('AuthorizationError');
      expect(response.body.error.message).toContain('CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR');
    });

    it('should deny unknown roles', async () => {
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user111',
          username: 'unknown',
          role: 'UNKNOWN_ROLE',
          isActive: true
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer unknown-token')
        .send({ firstName: 'Test' });

      expect(response.status).toBe(403);
    });
  });

  describe('Health Check Authentication', () => {
    it('should allow health check without authentication', async () => {
      // REQ-019: Health check endpoint should not require auth
      const response = await request(app)
        .get('/api/v1/health');

      expect(response.status).toBe(200);
      expect(mockSecurityClient.verifyToken).not.toHaveBeenCalled();
    });

    it('should ignore authorization header on health check', async () => {
      const response = await request(app)
        .get('/api/v1/health')
        .set('Authorization', 'Bearer any-token');

      expect(response.status).toBe(200);
      expect(mockSecurityClient.verifyToken).not.toHaveBeenCalled();
    });
  });

  describe('Token Refresh Scenarios', () => {
    it('should handle token that becomes invalid during request', async () => {
      let callCount = 0;
      mockSecurityClient.verifyToken.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return Promise.resolve({
            valid: true,
            user: {
              id: 'user123',
              username: 'testuser',
              role: 'CUSTOMER_SERVICE',
              isActive: true
            }
          });
        } else {
          return Promise.resolve({
            valid: false,
            error: 'Token expired',
            user: null
          });
        }
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer expiring-token')
        .send({ firstName: 'Test' });

      // First call should succeed since token validates initially
      expect(response.status).not.toBe(401);
    });
  });

  describe('User Context', () => {
    it('should pass user context through request pipeline', async () => {
      const userData = {
        id: 'user123',
        username: 'contextuser',
        role: 'BRANCH_MANAGER',
        isActive: true,
        email: 'user@example.com',
        lastLoginAt: '2023-12-01T10:00:00Z'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: userData
      });

      // Create a test consumer to ensure we get a valid response
      const consumerRepo = dataSource.getRepository(Consumer);
      await consumerRepo.save({
        ssn: '123-45-6789',
        firstName: 'Context',
        lastName: 'Test',
        dateOfBirth: new Date('1980-01-01'),
        currentAddressStreet: '123 Test St',
        currentAddressCity: 'Test City',
        currentAddressState: 'TS',
        currentAddressZipCode: '12345',
        creditScore: 700
      });

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer context-token')
        .send({ firstName: 'Context' });

      expect(response.status).toBe(200);
      
      // User context should be filtered to only necessary fields
      // (We can't directly inspect req.user from here, but the fact
      // that the request succeeded means the context was properly set)
    });
  });

  describe('Security Headers', () => {
    it('should not expose sensitive information in error responses', async () => {
      mockSecurityClient.verifyToken.mockRejectedValue(
        new Error('Token validation failed: secret-key-12345 is invalid')
      );

      const response = await request(app)
        .post('/api/v1/search')
        .set('Authorization', 'Bearer bad-token')
        .send({ firstName: 'Test' });

      expect(response.status).toBe(401);
      expect(JSON.stringify(response.body)).not.toContain('secret-key-12345');
    });

    it('should handle concurrent authentication requests', async () => {
      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'concurrent',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      // Send multiple requests concurrently
      const requests = Array(5).fill(null).map(() =>
        request(app)
          .post('/api/v1/search')
          .set('Authorization', 'Bearer concurrent-token')
          .send({ firstName: 'Test' })
      );

      const responses = await Promise.all(requests);

      // All should succeed
      responses.forEach(response => {
        expect(response.status).not.toBe(401);
        expect(response.status).not.toBe(403);
      });

      // Security client should be called for each request
      expect(mockSecurityClient.verifyToken).toHaveBeenCalledTimes(5);
    });
  });

  describe('Error Response Format', () => {
    it('should return consistent error format for auth failures', async () => {
      const authScenarios = [
        {
          name: 'missing header',
          setup: () => {},
          request: () => request(app)
            .post('/api/v1/search')
            .send({ firstName: 'Test' })
        },
        {
          name: 'invalid token',
          setup: () => {
            mockSecurityClient.verifyToken.mockResolvedValue({
              valid: false,
              user: null
            });
          },
          request: () => request(app)
            .post('/api/v1/search')
            .set('Authorization', 'Bearer invalid')
            .send({ firstName: 'Test' })
        },
        {
          name: 'wrong role',
          setup: () => {
            mockSecurityClient.verifyToken.mockResolvedValue({
              valid: true,
              user: {
                id: 'user123',
                username: 'wrongrole',
                role: 'INFORMATION',
                isActive: true
              }
            });
          },
          request: () => request(app)
            .post('/api/v1/search')
            .set('Authorization', 'Bearer wrong-role')
            .send({ firstName: 'Test' })
        }
      ];

      for (const scenario of authScenarios) {
        scenario.setup();
        const response = await scenario.request();

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('message');
        expect(response.body.error).toHaveProperty('type');
        expect(response.body.error).toHaveProperty('timestamp');
        expect(response.body.error.type).toMatch(/AuthenticationError|AuthorizationError/);
      }
    });
  });
});