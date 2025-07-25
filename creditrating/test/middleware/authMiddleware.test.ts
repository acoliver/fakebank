import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { SecurityClient } from '@fakebank/security-client';
import { createAuthMiddleware } from '@middleware/authMiddleware';

describe('authMiddleware', () => {
  let authMiddleware: ReturnType<typeof createAuthMiddleware>;
  let mockSecurityClient: any;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockSecurityClient = {
      verifyToken: vi.fn()
    };

    authMiddleware = createAuthMiddleware(mockSecurityClient as SecurityClient);

    mockReq = {
      headers: {}
    };

    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn()
    };

    mockNext = vi.fn();
  });

  describe('Authentication', () => {
    it('should authenticate valid JWT token', async () => {
      // REQ-001: Service must authenticate bank officials using JWT tokens from the security service
      mockReq.headers = {
        authorization: 'Bearer valid-jwt-token'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockSecurityClient.verifyToken).toHaveBeenCalledWith('valid-jwt-token');
      expect(mockNext).toHaveBeenCalledWith();
      expect(mockNext).toHaveBeenCalledTimes(1);
    });

    it('should reject missing authorization header', async () => {
      // REQ-020: All endpoints except health check require valid JWT authentication
      mockReq.headers = {};

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthenticationError',
          message: 'Missing or invalid authorization header'
        })
      );
      expect(mockSecurityClient.verifyToken).not.toHaveBeenCalled();
    });

    it('should reject invalid authorization header format', async () => {
      mockReq.headers = {
        authorization: 'InvalidFormat token'
      };

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthenticationError',
          message: 'Missing or invalid authorization header'
        })
      );
    });

    it('should reject empty bearer token', async () => {
      mockReq.headers = {
        authorization: 'Bearer '
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: false,
        user: null
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthenticationError'
        })
      );
    });

    it('should reject invalid token', async () => {
      mockReq.headers = {
        authorization: 'Bearer invalid-token'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: false,
        user: null
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthenticationError',
          message: 'Invalid token'
        })
      );
    });

    it('should handle token validation errors', async () => {
      mockReq.headers = {
        authorization: 'Bearer error-token'
      };

      mockSecurityClient.verifyToken.mockRejectedValue(new Error('Network error'));

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthenticationError',
          message: 'Token validation failed'
        })
      );
    });
  });

  describe('Authorization', () => {
    it('should allow CUSTOMER_SERVICE role', async () => {
      // REQ-002: Only CUSTOMER_SERVICE, BRANCH_MANAGER, and SUPERVISOR roles can perform credit checks
      mockReq.headers = {
        authorization: 'Bearer valid-token'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user123',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect((mockReq as any).user).toEqual({
        id: 'user123',
        username: 'testuser',
        role: 'CUSTOMER_SERVICE'
      });
    });

    it('should allow BRANCH_MANAGER role', async () => {
      // REQ-002: Only CUSTOMER_SERVICE, BRANCH_MANAGER, and SUPERVISOR roles
      mockReq.headers = {
        authorization: 'Bearer valid-token'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user456',
          username: 'manager',
          role: 'BRANCH_MANAGER',
          isActive: true
        }
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should allow SUPERVISOR role', async () => {
      // REQ-002: Only CUSTOMER_SERVICE, BRANCH_MANAGER, and SUPERVISOR roles
      mockReq.headers = {
        authorization: 'Bearer valid-token'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user789',
          username: 'supervisor',
          role: 'SUPERVISOR',
          isActive: true
        }
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should reject INFORMATION role', async () => {
      // REQ-002: INFORMATION role should not have access
      mockReq.headers = {
        authorization: 'Bearer valid-token'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user999',
          username: 'infouser',
          role: 'INFORMATION',
          isActive: true
        }
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthorizationError',
          message: 'User must have one of the following roles: CUSTOMER_SERVICE, BRANCH_MANAGER, SUPERVISOR'
        })
      );
    });

    it('should reject unknown roles', async () => {
      mockReq.headers = {
        authorization: 'Bearer valid-token'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user111',
          username: 'unknown',
          role: 'UNKNOWN_ROLE',
          isActive: true
        }
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthorizationError'
        })
      );
    });

    it('should reject inactive users', async () => {
      mockReq.headers = {
        authorization: 'Bearer valid-token'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: {
          id: 'user222',
          username: 'inactive',
          role: 'CUSTOMER_SERVICE',
          isActive: false
        }
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      // Token validation should fail for inactive users
      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthenticationError'
        })
      );
    });
  });

  describe('User Context', () => {
    it('should attach user info to request', async () => {
      mockReq.headers = {
        authorization: 'Bearer valid-token'
      };

      const userInfo = {
        id: 'user333',
        username: 'contextuser',
        role: 'BRANCH_MANAGER',
        isActive: true,
        lastLoginAt: '2023-12-01T10:00:00Z'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: true,
        user: userInfo
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect((mockReq as any).user).toEqual({
        id: userInfo.id,
        username: userInfo.username,
        role: userInfo.role
      });
      // Should not include extra fields like isActive or lastLoginAt
      expect((mockReq as any).user.isActive).toBeUndefined();
      expect((mockReq as any).user.lastLoginAt).toBeUndefined();
    });

    it('should not modify request on authentication failure', async () => {
      mockReq.headers = {
        authorization: 'Bearer invalid-token'
      };

      mockSecurityClient.verifyToken.mockResolvedValue({
        valid: false,
        user: null
      });

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect((mockReq as any).user).toBeUndefined();
    });
  });

  describe('Error Handling', () => {
    it('should preserve authentication errors', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      const authError = new Error('Authentication failed');
      authError.name = 'AuthenticationError';
      mockSecurityClient.verifyToken.mockRejectedValue(authError);

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(authError);
    });

    it('should preserve authorization errors', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      const authzError = new Error('Insufficient permissions');
      authzError.name = 'AuthorizationError';
      mockSecurityClient.verifyToken.mockRejectedValue(authzError);

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(authzError);
    });

    it('should wrap unknown errors as authentication errors', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockSecurityClient.verifyToken.mockRejectedValue(new Error('Unknown error'));

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthenticationError',
          message: 'Token validation failed'
        })
      );
    });
  });

  describe('Security', () => {
    it('should not expose token in error messages', async () => {
      const sensitiveToken = 'Bearer super-secret-token-12345';
      mockReq.headers = {
        authorization: sensitiveToken
      };

      mockSecurityClient.verifyToken.mockRejectedValue(new Error('Invalid signature'));

      await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

      const error = (mockNext as any).mock.calls[0][0];
      expect(error.message).not.toContain('super-secret-token-12345');
    });

    it('should handle malformed tokens gracefully', async () => {
      const malformedTokens = [
        'Bearer ',
        'Bearer  ',
        'Bearer\t',
        'Bearer null',
        'Bearer undefined',
        'Bearer {}',
        'Bearer []'
      ];

      for (const token of malformedTokens) {
        mockReq.headers = { authorization: token };
        mockSecurityClient.verifyToken.mockResolvedValue({ valid: false, user: null });

        await authMiddleware(mockReq as Request, mockRes as Response, mockNext);

        expect(mockNext).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'AuthenticationError'
          })
        );
      }
    });
  });
});