import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { authenticate, authorize, AuthenticatedRequest } from '@middleware/auth';
import { server } from '../../utils/mockServices';
import { http, HttpResponse } from 'msw';

describe('auth middleware', () => {
  let mockReq: Partial<AuthenticatedRequest>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    server.listen();
    
    mockReq = {
      headers: {},
    };
    
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
    
    mockNext = vi.fn();
  });

  afterEach(() => {
    server.resetHandlers();
    server.close();
    vi.clearAllMocks();
  });

  describe('authenticate', () => {
    it('should authenticate valid token and attach user to request - REQ-008', async () => {
      mockReq.headers = {
        authorization: 'Bearer valid_BRANCH_MANAGER',
      };

      await authenticate(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);

      expect(mockReq.user).toBeDefined();
      expect(mockReq.user?.username).toBe('testuser');
      expect(mockReq.user?.roles).toContain('BRANCH_MANAGER');
      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should reject request with no token', async () => {
      await authenticate(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'No token provided' });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject request with invalid token format', async () => {
      mockReq.headers = {
        authorization: 'Basic sometoken',
      };

      await authenticate(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'No token provided' });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject request with invalid token', async () => {
      mockReq.headers = {
        authorization: 'Bearer invalid_token',
      };

      await authenticate(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Invalid token' });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should handle all user roles - REQ-009', async () => {
      const roles = ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR', 'INFORMATION'];
      
      for (const role of roles) {
        mockReq.headers = {
          authorization: `Bearer valid_${role}`,
        };
        mockReq.user = undefined;

        await authenticate(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);

        expect(mockReq.user?.roles).toContain(role);
      }
    });

    it('should handle security service errors', async () => {
      server.use(
        http.post('http://localhost:3000/api/v1/auth/validate', () => {
          return new HttpResponse(null, { status: 503 });
        })
      );

      mockReq.headers = {
        authorization: 'Bearer valid_token',
      };

      await authenticate(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Internal server error' });
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('authorize', () => {
    it('should allow access for authorized role - REQ-009', () => {
      mockReq.user = {
        sub: 'user123',
        username: 'testuser',
        roles: ['BRANCH_MANAGER'],
      };

      const middleware = authorize('BRANCH_MANAGER', 'SUPERVISOR');
      middleware(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should deny access for unauthorized role', () => {
      mockReq.user = {
        sub: 'user123',
        username: 'testuser',
        roles: ['CUSTOMER_SERVICE'],
      };

      const middleware = authorize('BRANCH_MANAGER', 'SUPERVISOR');
      middleware(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Forbidden' });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should handle multiple roles correctly', () => {
      mockReq.user = {
        sub: 'user123',
        username: 'testuser',
        roles: ['CUSTOMER_SERVICE', 'BRANCH_MANAGER'],
      };

      const middleware = authorize('SUPERVISOR', 'BRANCH_MANAGER');
      middleware(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should return 401 if no user in request', () => {
      mockReq.user = undefined;

      const middleware = authorize('BRANCH_MANAGER');
      middleware(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Unauthorized' });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should enforce role-based access for account operations - REQ-009', () => {
      // CUSTOMER_SERVICE can read but not modify
      mockReq.user = {
        sub: 'user123',
        username: 'testuser',
        roles: ['CUSTOMER_SERVICE'],
      };

      const readMiddleware = authorize('CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR', 'INFORMATION');
      readMiddleware(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);
      expect(mockNext).toHaveBeenCalled();

      mockNext.mockClear();
      mockRes.status = vi.fn().mockReturnThis();

      const writeMiddleware = authorize('BRANCH_MANAGER', 'SUPERVISOR');
      writeMiddleware(mockReq as AuthenticatedRequest, mockRes as Response, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(403);
    });
  });
});