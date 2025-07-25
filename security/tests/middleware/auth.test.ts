import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { authenticate, authorize } from '@middleware/auth.js';
import { TokenService } from '@services/TokenService.js';
import { UnauthorizedError } from '@utils/errors.js';

vi.mock('@services/TokenService.js');

describe('auth middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let mockTokenService: any;

  beforeEach(() => {
    mockReq = {
      headers: {}
    };
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn()
    };
    mockNext = vi.fn();
    
    mockTokenService = {
      verifyToken: vi.fn()
    };
    TokenService.prototype.verifyToken = mockTokenService.verifyToken;
    
    vi.clearAllMocks();
  });

  describe('authenticate', () => {
    it('should authenticate valid Bearer token [REQ-008]', () => {
      mockReq.headers = { authorization: 'Bearer valid.token' };
      const mockPayload = {
        userId: 'U-123-456-789',
        username: 'testuser',
        role: 'CUSTOMER_SERVICE',
        iat: Date.now(),
        exp: Date.now() + 3600000
      };
      mockTokenService.verifyToken.mockReturnValue(mockPayload);

      authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockTokenService.verifyToken).toHaveBeenCalledWith('valid.token');
      expect(mockReq.user).toEqual({
        id: mockPayload.userId,
        username: mockPayload.username,
        role: mockPayload.role,
        isActive: true
      });
      expect(mockNext).toHaveBeenCalled();
    });

    it('should reject missing authorization header', () => {
      authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });

    it('should reject invalid Bearer format', () => {
      mockReq.headers = { authorization: 'InvalidFormat token' };

      authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });

    it('should reject invalid token', () => {
      mockReq.headers = { authorization: 'Bearer invalid.token' };
      mockTokenService.verifyToken.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });
  });

  describe('authorize', () => {
    it('should allow authorized role [REQ-018]', () => {
      mockReq.user = {
        id: 'U-123-456-789',
        username: 'supervisor',
        role: 'SUPERVISOR',
        isActive: true
      };

      const middleware = authorize('SUPERVISOR', 'BRANCH_MANAGER');
      middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should reject unauthorized role', () => {
      mockReq.user = {
        id: 'U-123-456-789',
        username: 'agent',
        role: 'CUSTOMER_SERVICE',
        isActive: true
      };

      const middleware = authorize('SUPERVISOR', 'BRANCH_MANAGER');
      middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });

    it('should reject when no user is authenticated', () => {
      const middleware = authorize('SUPERVISOR');
      middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });

    it('should allow multiple roles', () => {
      mockReq.user = {
        id: 'U-123-456-789',
        username: 'manager',
        role: 'BRANCH_MANAGER',
        isActive: true
      };

      const middleware = authorize('SUPERVISOR', 'BRANCH_MANAGER', 'INFORMATION');
      middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });
  });
});