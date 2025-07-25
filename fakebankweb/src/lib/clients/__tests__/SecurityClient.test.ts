import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SecurityClient } from '../SecurityClient';
import type { LoginRequest, LoginResponse, User, AuthToken } from '@/types';

// Mock fetch globally
global.fetch = vi.fn();

describe('SecurityClient', () => {
  let client: SecurityClient;
  const mockToken = 'mock-jwt-token';
  const baseUrl = 'http://localhost:3001';

  beforeEach(() => {
    client = new SecurityClient(baseUrl);
    vi.clearAllMocks();
  });

  describe('login', () => {
    it('should authenticate user with valid credentials [REQ-001]', async () => {
      const loginRequest: LoginRequest = {
        username: 'testuser',
        password: 'testpass123',
      };

      const mockResponse: LoginResponse = {
        user: {
          id: 'user-123',
          username: 'testuser',
          email: 'test@fakebank.com',
          roles: [{ id: 'role-1', name: 'CUSTOMER_SERVICE', permissions: [] }],
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        token: {
          accessToken: mockToken,
          refreshToken: 'refresh-token',
          expiresIn: 3600,
          tokenType: 'Bearer',
        },
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.login(loginRequest);

      expect(result).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/auth/login`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(loginRequest),
        })
      );
    });

    it('should handle invalid credentials', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Invalid credentials' }),
      });

      const loginRequest: LoginRequest = {
        username: 'invalid',
        password: 'wrong',
      };

      await expect(client.login(loginRequest)).rejects.toThrow('Authentication failed');
    });
  });

  describe('refreshToken', () => {
    it('should refresh authentication token', async () => {
      const refreshToken = 'refresh-token';
      const mockNewToken: AuthToken = {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
        expiresIn: 3600,
        tokenType: 'Bearer',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockNewToken,
      });

      const result = await client.refreshToken(refreshToken);

      expect(result).toEqual(mockNewToken);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/auth/refresh`,
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        })
      );
    });
  });

  describe('logout', () => {
    it('should logout user and invalidate token', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });

      await client.logout(mockToken);

      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/auth/logout`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });
  });

  describe('getCurrentUser', () => {
    it('should fetch current user information', async () => {
      const mockUser: User = {
        id: 'user-123',
        username: 'testuser',
        email: 'test@fakebank.com',
        roles: [{ id: 'role-1', name: 'CUSTOMER_SERVICE', permissions: [] }],
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockUser,
      });

      const result = await client.getCurrentUser(mockToken);

      expect(result).toEqual(mockUser);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/auth/me`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });
  });

  describe('validateToken', () => {
    it('should validate a valid token', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ valid: true }),
      });

      const result = await client.validateToken(mockToken);

      expect(result).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/auth/validate`,
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ token: mockToken }),
        })
      );
    });

    it('should return false for invalid token', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 401,
      });

      const result = await client.validateToken('invalid-token');

      expect(result).toBe(false);
    });
  });

  describe('user management [REQ-005]', () => {
    describe('getUsers', () => {
      it('should fetch all users for SUPERVISOR role', async () => {
        const mockUsers: User[] = [
          {
            id: 'user-1',
            username: 'user1',
            email: 'user1@fakebank.com',
            roles: [{ id: 'role-1', name: 'CUSTOMER_SERVICE', permissions: [] }],
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            id: 'user-2',
            username: 'user2',
            email: 'user2@fakebank.com',
            roles: [{ id: 'role-2', name: 'BRANCH_MANAGER', permissions: [] }],
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ];

        (global.fetch as any).mockResolvedValueOnce({
          ok: true,
          json: async () => mockUsers,
        });

        const result = await client.getUsers(mockToken);

        expect(result).toEqual(mockUsers);
        expect(fetch).toHaveBeenCalledWith(
          `${baseUrl}/api/users`,
          expect.objectContaining({
            headers: expect.objectContaining({
              Authorization: `Bearer ${mockToken}`,
            }),
          })
        );
      });

      it('should handle unauthorized access', async () => {
        (global.fetch as any).mockResolvedValueOnce({
          ok: false,
          status: 403,
          json: async () => ({ error: 'Insufficient permissions' }),
        });

        await expect(client.getUsers(mockToken)).rejects.toThrow('Insufficient permissions');
      });
    });

    describe('createUser', () => {
      it('should create a new user', async () => {
        const newUser = {
          username: 'newuser',
          email: 'newuser@fakebank.com',
          password: 'SecurePass123!',
          roles: [{ id: 'role-1', name: 'CUSTOMER_SERVICE' as const, permissions: [] }],
        };

        const mockCreatedUser: User = {
          id: 'user-new',
          username: newUser.username,
          email: newUser.email,
          roles: newUser.roles,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        (global.fetch as any).mockResolvedValueOnce({
          ok: true,
          json: async () => mockCreatedUser,
        });

        const result = await client.createUser(mockToken, newUser);

        expect(result).toEqual(mockCreatedUser);
        expect(fetch).toHaveBeenCalledWith(
          `${baseUrl}/api/users`,
          expect.objectContaining({
            method: 'POST',
            headers: expect.objectContaining({
              Authorization: `Bearer ${mockToken}`,
              'Content-Type': 'application/json',
            }),
            body: JSON.stringify(newUser),
          })
        );
      });
    });

    describe('revokeAccess', () => {
      it('should revoke user access', async () => {
        const userId = 'user-123';

        (global.fetch as any).mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        });

        await client.revokeAccess(mockToken, userId);

        expect(fetch).toHaveBeenCalledWith(
          `${baseUrl}/api/users/${userId}/revoke`,
          expect.objectContaining({
            method: 'POST',
            headers: expect.objectContaining({
              Authorization: `Bearer ${mockToken}`,
            }),
          })
        );
      });
    });
  });
});