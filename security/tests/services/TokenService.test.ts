import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import { TokenService } from '@services/TokenService.js';
import { UserInfo } from '../../src/types/index.js';

vi.mock('jsonwebtoken');

describe('TokenService', () => {
  let tokenService: TokenService;
  const mockUserInfo: UserInfo = {
    id: 'U-123-456-789',
    username: 'testuser',
    role: 'CUSTOMER_SERVICE',
    isActive: true,
    lastLoginAt: '2024-01-01T00:00:00Z'
  };

  beforeEach(() => {
    tokenService = new TokenService();
    vi.clearAllMocks();
  });

  describe('generateToken', () => {
    it('should generate JWT token with user info [REQ-005]', () => {
      const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature';
      vi.mocked(jwt.sign).mockReturnValue(mockToken as any);

      const token = tokenService.generateToken(mockUserInfo);

      expect(jwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockUserInfo.id,
          username: mockUserInfo.username,
          role: mockUserInfo.role
        }),
        expect.any(String),
        { expiresIn: '1h' }
      );
      expect(token).toBe(mockToken);
    });

    it('should set 1 hour expiry [REQ-005]', () => {
      vi.mocked(jwt.sign).mockReturnValue('token' as any);

      tokenService.generateToken(mockUserInfo);

      expect(jwt.sign).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        { expiresIn: '1h' }
      );
    });
  });

  describe('verifyToken', () => {
    it('should verify and decode valid token', () => {
      const mockPayload = {
        userId: 'U-123-456-789',
        username: 'testuser',
        role: 'CUSTOMER_SERVICE',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600
      };
      vi.mocked(jwt.verify).mockReturnValue(mockPayload as any);

      const payload = tokenService.verifyToken('valid.token');

      expect(jwt.verify).toHaveBeenCalledWith('valid.token', expect.any(String));
      expect(payload).toEqual(mockPayload);
    });

    it('should throw error for invalid token', () => {
      vi.mocked(jwt.verify).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      expect(() => tokenService.verifyToken('invalid.token')).toThrow('Invalid token');
    });

    it('should throw error for expired token', () => {
      vi.mocked(jwt.verify).mockImplementation(() => {
        throw new jwt.TokenExpiredError('Token expired', new Date());
      });

      expect(() => tokenService.verifyToken('expired.token')).toThrow();
    });
  });

  describe('refreshToken', () => {
    it('should generate new token from existing valid token', () => {
      const mockPayload = {
        userId: 'U-123-456-789',
        username: 'testuser',
        role: 'CUSTOMER_SERVICE',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600
      };
      vi.mocked(jwt.verify).mockReturnValue(mockPayload as any);
      vi.mocked(jwt.sign).mockReturnValue('new.token' as any);

      const newToken = tokenService.refreshToken('old.token');

      expect(jwt.verify).toHaveBeenCalledWith('old.token', expect.any(String));
      expect(jwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockPayload.userId,
          username: mockPayload.username,
          role: mockPayload.role
        }),
        expect.any(String),
        { expiresIn: '1h' }
      );
      expect(newToken).toBe('new.token');
    });

    it('should throw error for invalid token during refresh', () => {
      vi.mocked(jwt.verify).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      expect(() => tokenService.refreshToken('invalid.token')).toThrow('Invalid token');
    });
  });
});