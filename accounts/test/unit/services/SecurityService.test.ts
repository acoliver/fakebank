import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SecurityService } from '@services/SecurityService';
import { ServiceUnavailableError } from '@utils/errors';
import { server } from '../../utils/mockServices';
import { http, HttpResponse } from 'msw';

describe('SecurityService', () => {
  let securityService: SecurityService;

  beforeEach(() => {
    server.listen();
    securityService = new SecurityService();
  });

  afterEach(() => {
    server.resetHandlers();
    server.close();
  });

  describe('validateToken', () => {
    it('should validate a valid token - REQ-008', async () => {
      const result = await securityService.validateToken('valid_BRANCH_MANAGER');

      expect(result.valid).toBe(true);
      expect(result.payload).toBeDefined();
      expect(result.payload?.username).toBe('testuser');
      expect(result.payload?.roles).toContain('BRANCH_MANAGER');
    });

    it('should return invalid for invalid token', async () => {
      const result = await securityService.validateToken('invalid_token');

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Invalid token');
      expect(result.payload).toBeUndefined();
    });

    it('should handle different user roles - REQ-009', async () => {
      const roles = ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR', 'INFORMATION'];
      
      for (const role of roles) {
        const result = await securityService.validateToken(`valid_${role}`);
        expect(result.valid).toBe(true);
        expect(result.payload?.roles).toContain(role);
      }
    });

    it('should handle service unavailable', async () => {
      server.use(
        http.post('http://localhost:3001/api/v1/auth/validate', () => {
          return new HttpResponse(null, { status: 503 });
        })
      );

      await expect(
        securityService.validateToken('valid_token')
      ).rejects.toThrow(ServiceUnavailableError);
    });
  });

  describe('extractTokenFromHeader', () => {
    it('should extract token from valid Bearer header', async () => {
      const token = await securityService.extractTokenFromHeader('Bearer valid_token_123');
      expect(token).toBe('valid_token_123');
    });

    it('should return null for missing header', async () => {
      const token = await securityService.extractTokenFromHeader(undefined);
      expect(token).toBeNull();
    });

    it('should return null for non-Bearer header', async () => {
      const token = await securityService.extractTokenFromHeader('Basic sometoken');
      expect(token).toBeNull();
    });

    it('should return null for malformed Bearer header', async () => {
      const token = await securityService.extractTokenFromHeader('Bearer');
      expect(token).toBeNull();
    });
  });

  describe('checkServiceHealth', () => {
    it('should return true when service is healthy', async () => {
      const isHealthy = await securityService.checkServiceHealth();
      expect(isHealthy).toBe(true);
    });

    it('should return false when service is unhealthy', async () => {
      server.use(
        http.get('http://localhost:3001/api/v1/health', () => {
          return new HttpResponse(null, { status: 503 });
        })
      );

      const isHealthy = await securityService.checkServiceHealth();
      expect(isHealthy).toBe(false);
    });

    it('should handle network errors', async () => {
      server.use(
        http.get('http://localhost:3001/api/v1/health', () => {
          return HttpResponse.error();
        })
      );

      const isHealthy = await securityService.checkServiceHealth();
      expect(isHealthy).toBe(false);
    });
  });

  describe('initialize', () => {
    it('should initialize successfully when service is healthy', async () => {
      await expect(securityService.initialize()).resolves.not.toThrow();
    });

    it('should throw ServiceUnavailableError when service is unhealthy', async () => {
      server.use(
        http.get('http://localhost:3001/api/v1/health', () => {
          return new HttpResponse(null, { status: 503 });
        })
      );

      await expect(securityService.initialize()).rejects.toThrow(ServiceUnavailableError);
    });
  });
});