import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcrypt';
import { AuthService } from '@services/AuthService.js';
import { UserService } from '@services/UserService.js';
import { TokenService } from '@services/TokenService.js';
import { UnauthorizedError } from '@utils/errors.js';
import { createMockUser } from '../utils/testHelpers.js';

vi.mock('bcrypt');
vi.mock('@services/UserService.js');
vi.mock('@services/TokenService.js');

describe('AuthService', () => {
  let authService: AuthService;
  let mockUserService: any;
  let mockTokenService: any;

  beforeEach(() => {
    mockUserService = {
      findByUsername: vi.fn(),
      findById: vi.fn(),
      updateLastLogin: vi.fn()
    };
    mockTokenService = {
      generateToken: vi.fn(),
      verifyToken: vi.fn(),
      refreshToken: vi.fn()
    };
    
    authService = new AuthService();
    (authService as any).userService = mockUserService;
    (authService as any).tokenService = mockTokenService;
    
    vi.clearAllMocks();
  });

  describe('login', () => {
    it('should authenticate user with valid credentials [REQ-001]', async () => {
      const mockUser = createMockUser({
        username: 'testuser',
        passwordHash: '$2b$10$validhash'
      });
      mockUserService.findByUsername.mockResolvedValue(mockUser);
      vi.mocked(bcrypt.compare).mockResolvedValue(true as any);
      mockTokenService.generateToken.mockReturnValue('valid.jwt.token');
      mockUserService.updateLastLogin.mockResolvedValue(undefined);

      const result = await authService.login({
        username: 'testuser',
        password: 'password123'
      });

      expect(mockUserService.findByUsername).toHaveBeenCalledWith('testuser');
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', '$2b$10$validhash');
      expect(mockUserService.updateLastLogin).toHaveBeenCalledWith('U-123-456-789');
      expect(mockTokenService.generateToken).toHaveBeenCalledWith({
        id: mockUser.id,
        username: mockUser.username,
        role: mockUser.role,
        isActive: mockUser.isActive,
        lastLoginAt: undefined
      });
      expect(result).toEqual({
        token: 'valid.jwt.token',
        user: {
          id: mockUser.id,
          username: mockUser.username,
          role: mockUser.role,
          isActive: mockUser.isActive,
          lastLoginAt: undefined
        }
      });
    });

    it('should throw error for non-existent user', async () => {
      mockUserService.findByUsername.mockResolvedValue(null);

      await expect(authService.login({
        username: 'nonexistent',
        password: 'password123'
      })).rejects.toThrow(UnauthorizedError);
    });

    it('should throw error for invalid password', async () => {
      const mockUser = createMockUser();
      mockUserService.findByUsername.mockResolvedValue(mockUser);
      vi.mocked(bcrypt.compare).mockResolvedValue(false as any);

      await expect(authService.login({
        username: 'testuser',
        password: 'wrongpassword'
      })).rejects.toThrow(UnauthorizedError);
    });

    it('should throw error for inactive user', async () => {
      const mockUser = createMockUser({ isActive: false });
      mockUserService.findByUsername.mockResolvedValue(mockUser);
      vi.mocked(bcrypt.compare).mockResolvedValue(true as any);

      await expect(authService.login({
        username: 'testuser',
        password: 'password123'
      })).rejects.toThrow(UnauthorizedError);
    });

    it('should not return password hash in response [REQ-013]', async () => {
      const mockUser = createMockUser();
      mockUserService.findByUsername.mockResolvedValue(mockUser);
      mockUserService.updateLastLogin.mockResolvedValue(undefined);
      vi.mocked(bcrypt.compare).mockResolvedValue(true as any);
      mockTokenService.generateToken.mockReturnValue('token');

      const result = await authService.login({
        username: 'testuser',
        password: 'password123'
      });

      expect(result.user).not.toHaveProperty('passwordHash');
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token [REQ-008]', async () => {
      const mockPayload = {
        userId: 'U-123-456-789',
        username: 'testuser',
        role: 'CUSTOMER_SERVICE' as const,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600
      };
      mockTokenService.verifyToken.mockReturnValue(mockPayload);
      
      const mockUser = createMockUser();
      mockUserService.findById.mockResolvedValue(mockUser);

      const result = await authService.verifyToken('valid.token');

      expect(mockTokenService.verifyToken).toHaveBeenCalledWith('valid.token');
      expect(result).toEqual({
        valid: true,
        user: {
          id: mockUser.id,
          username: mockUser.username,
          role: mockUser.role,
          isActive: mockUser.isActive,
          lastLoginAt: mockUser.lastLoginAt?.toISOString()
        }
      });
    });

    it('should return invalid for expired token', async () => {
      mockTokenService.verifyToken.mockImplementation(() => {
        throw new UnauthorizedError('Token expired');
      });

      const result = await authService.verifyToken('expired.token');

      expect(result).toEqual({
        valid: false,
        error: 'Token expired'
      });
    });

    it('should return invalid for malformed token', async () => {
      mockTokenService.verifyToken.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      const result = await authService.verifyToken('malformed.token');

      expect(result).toEqual({
        valid: false,
        error: 'Invalid token'
      });
    });
  });

  describe('refreshToken', () => {
    it('should refresh valid token', async () => {
      const mockPayload = {
        userId: 'U-123-456-789',
        username: 'testuser',
        role: 'CUSTOMER_SERVICE' as const,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 1800
      };
      mockTokenService.verifyToken.mockReturnValue(mockPayload);
      mockTokenService.refreshToken.mockReturnValue('new.token');
      
      const mockUser = createMockUser();
      mockUserService.findById.mockResolvedValue(mockUser);

      const result = await authService.refreshToken('old.token');

      expect(mockTokenService.refreshToken).toHaveBeenCalledWith('old.token');
      expect(result).toEqual({
        token: 'new.token',
        user: {
          id: mockUser.id,
          username: mockUser.username,
          role: mockUser.role,
          isActive: mockUser.isActive,
          lastLoginAt: mockUser.lastLoginAt?.toISOString()
        }
      });
    });
  });
});