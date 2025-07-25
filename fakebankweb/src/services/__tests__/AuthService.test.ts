import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService, getAuthService } from '../AuthService';
import { SecurityClient } from '@lib/clients';
import type { LoginRequest, LoginResponse, User, AuthToken } from '@/types';

vi.mock('@lib/clients');

describe('AuthService', () => {
  let authService: AuthService;
  let mockSecurityClient: any;

  const mockUser: User = {
    id: 'user-123',
    username: 'testuser',
    email: 'test@fakebank.com',
    roles: [
      {
        id: 'role-1',
        name: 'CUSTOMER_SERVICE',
        permissions: ['view_customers', 'create_applications'],
      },
    ],
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockToken: AuthToken = {
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
    expiresIn: 3600,
    tokenType: 'Bearer',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockSecurityClient = {
      login: vi.fn(),
      logout: vi.fn(),
      getCurrentUser: vi.fn(),
      refreshToken: vi.fn(),
      validateToken: vi.fn(),
    };
    (SecurityClient as any).mockImplementation(() => mockSecurityClient);
    authService = new AuthService();
  });

  describe('login', () => {
    it('should authenticate user and store token [REQ-001]', async () => {
      const loginRequest: LoginRequest = {
        username: 'testuser',
        password: 'testpass123',
      };

      const mockResponse: LoginResponse = {
        user: mockUser,
        token: mockToken,
      };

      mockSecurityClient.login.mockResolvedValue(mockResponse);

      const result = await authService.login(loginRequest);

      expect(result).toEqual(mockResponse);
      expect(mockSecurityClient.login).toHaveBeenCalledWith(loginRequest);
    });

    it('should handle login failures', async () => {
      const loginRequest: LoginRequest = {
        username: 'invalid',
        password: 'wrong',
      };

      mockSecurityClient.login.mockRejectedValue(new Error('Invalid credentials'));

      await expect(authService.login(loginRequest)).rejects.toThrow('Invalid credentials');
    });
  });

  describe('logout', () => {
    it('should logout user and clear session', async () => {
      mockSecurityClient.logout.mockResolvedValue(undefined);

      await authService.logout();

      expect(mockSecurityClient.logout).toHaveBeenCalled();
    });
  });

  describe('getCurrentUser', () => {
    it('should return current authenticated user', async () => {
      mockSecurityClient.getCurrentUser.mockResolvedValue(mockUser);

      const result = await authService.getCurrentUser();

      expect(result).toEqual(mockUser);
    });

    it('should return null when not authenticated', async () => {
      mockSecurityClient.getCurrentUser.mockRejectedValue(new Error('Not authenticated'));

      const result = await authService.getCurrentUser();

      expect(result).toBeNull();
    });
  });

  describe('refreshToken', () => {
    it('should refresh authentication token', async () => {
      mockSecurityClient.refreshToken.mockResolvedValue(mockToken);

      const result = await authService.refreshToken();

      expect(result).toEqual(mockToken);
    });
  });

  describe('role and permission checks [REQ-007]', () => {
    it('should check if user has required role', () => {
      // Mock internal state with user
      authService['currentUser'] = mockUser;

      expect(authService.hasRole('CUSTOMER_SERVICE')).toBe(true);
      expect(authService.hasRole('SUPERVISOR')).toBe(false);
    });

    it('should check if user has required permission', () => {
      // Mock internal state with user
      authService['currentUser'] = mockUser;

      expect(authService.hasPermission('view_customers')).toBe(true);
      expect(authService.hasPermission('delete_users')).toBe(false);
    });
  });

  describe('token management', () => {
    it('should get stored token', () => {
      // Mock localStorage
      const mockToken = 'stored-token';
      Object.defineProperty(window, 'localStorage', {
        value: {
          getItem: vi.fn(() => mockToken),
        },
        writable: true,
      });

      const token = authService.getToken();

      expect(token).toBe(mockToken);
    });

    it('should check authentication status', () => {
      // Mock with valid token
      authService['token'] = mockToken;

      expect(authService.isAuthenticated()).toBe(true);

      // Mock without token
      authService['token'] = null;

      expect(authService.isAuthenticated()).toBe(false);
    });
  });

  describe('initialize', () => {
    it('should initialize auth state from storage', async () => {
      const storedToken = 'stored-access-token';
      
      Object.defineProperty(window, 'localStorage', {
        value: {
          getItem: vi.fn((key) => {
            if (key === 'auth_token') return storedToken;
            return null;
          }),
        },
        writable: true,
      });

      mockSecurityClient.validateToken.mockResolvedValue(true);
      mockSecurityClient.getCurrentUser.mockResolvedValue(mockUser);

      await authService.initialize();

      expect(mockSecurityClient.validateToken).toHaveBeenCalledWith(storedToken);
      expect(mockSecurityClient.getCurrentUser).toHaveBeenCalledWith(storedToken);
    });
  });

  describe('singleton pattern', () => {
    it('should return same instance', () => {
      const instance1 = getAuthService();
      const instance2 = getAuthService();

      expect(instance1).toBe(instance2);
    });
  });
});