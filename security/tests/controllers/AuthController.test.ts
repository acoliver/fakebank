import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { AuthController } from '@controllers/AuthController.js';
import { AuthService } from '@services/AuthService.js';
import { ZodError } from 'zod';

vi.mock('@services/AuthService.js');

describe('AuthController', () => {
  let authController: AuthController;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let mockAuthService: any;

  beforeEach(() => {
    mockAuthService = {
      login: vi.fn(),
      verifyToken: vi.fn(),
      refreshToken: vi.fn()
    };
    AuthService.prototype.login = mockAuthService.login;
    AuthService.prototype.verifyToken = mockAuthService.verifyToken;
    AuthService.prototype.refreshToken = mockAuthService.refreshToken;
    
    authController = new AuthController();
    
    mockReq = {
      body: {}
    };
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn()
    };
    mockNext = vi.fn();
    
    vi.clearAllMocks();
  });

  describe('login', () => {
    it('should handle successful login [REQ-001]', async () => {
      mockReq.body = { username: 'testuser', password: 'password123' };
      const mockLoginResult = {
        token: 'jwt.token',
        user: {
          id: 'U-123-456-789',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      };
      mockAuthService.login.mockResolvedValue(mockLoginResult);

      await authController.login(mockReq as Request, mockRes as Response, mockNext);

      expect(mockAuthService.login).toHaveBeenCalledWith({
        username: 'testuser',
        password: 'password123'
      });
      expect(mockRes.json).toHaveBeenCalledWith(mockLoginResult);
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should validate login request body', async () => {
      mockReq.body = { username: '', password: '' };

      await authController.login(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(ZodError));
      expect(mockAuthService.login).not.toHaveBeenCalled();
    });

    it('should handle login errors', async () => {
      mockReq.body = { username: 'testuser', password: 'password123' };
      const error = new Error('Login failed');
      mockAuthService.login.mockRejectedValue(error);

      await authController.login(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(error);
    });
  });

  describe('verify', () => {
    it('should handle successful token verification [REQ-008]', async () => {
      mockReq.body = { token: 'valid.jwt.token' };
      const mockVerifyResult = {
        valid: true,
        user: {
          id: 'U-123-456-789',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      };
      mockAuthService.verifyToken.mockResolvedValue(mockVerifyResult);

      await authController.verify(mockReq as Request, mockRes as Response, mockNext);

      expect(mockAuthService.verifyToken).toHaveBeenCalledWith('valid.jwt.token');
      expect(mockRes.json).toHaveBeenCalledWith(mockVerifyResult);
    });

    it('should validate verify request body', async () => {
      mockReq.body = { token: '' };

      await authController.verify(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(ZodError));
      expect(mockAuthService.verifyToken).not.toHaveBeenCalled();
    });

    it('should handle invalid token response', async () => {
      mockReq.body = { token: 'invalid.token' };
      const mockVerifyResult = {
        valid: false,
        error: 'Invalid token'
      };
      mockAuthService.verifyToken.mockResolvedValue(mockVerifyResult);

      await authController.verify(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.json).toHaveBeenCalledWith(mockVerifyResult);
    });
  });

  describe('refresh', () => {
    it('should handle token refresh request', async () => {
      mockReq.body = { token: 'old.jwt.token' };
      const mockRefreshResult = {
        token: 'new.jwt.token',
        user: {
          id: 'U-123-456-789',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      };
      mockAuthService.refreshToken.mockResolvedValue(mockRefreshResult);

      await authController.refresh(mockReq as Request, mockRes as Response, mockNext);

      expect(mockAuthService.refreshToken).toHaveBeenCalledWith('old.jwt.token');
      expect(mockRes.json).toHaveBeenCalledWith(mockRefreshResult);
    });
  });
});