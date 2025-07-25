import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SecurityClient } from '@client/SecurityClient.js';

// Mock fetch globally
global.fetch = vi.fn();

describe('SecurityClient', () => {
  let client: SecurityClient;
  const baseUrl = 'http://localhost:3001';

  beforeEach(() => {
    client = new SecurityClient({ baseUrl });
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with config [REQ-009]', () => {
      const customClient = new SecurityClient({ 
        baseUrl: 'http://example.com/',
        timeout: 5000 
      });
      expect(customClient).toBeDefined();
    });

    it('should handle baseUrl with trailing slash', () => {
      const customClient = new SecurityClient({ 
        baseUrl: 'http://example.com/' 
      });
      expect(customClient).toBeDefined();
    });
  });

  describe('login', () => {
    it('should send login request with credentials', async () => {
      const mockResponse = {
        token: 'jwt.token',
        user: {
          id: 'U-123-456-789',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      };
      vi.mocked(fetch).mockResolvedValue({
        ok: true,
        json: async () => mockResponse
      } as Response);

      const result = await client.login('testuser', 'password123');

      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/v1/auth/login`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json'
          }),
          body: JSON.stringify({ username: 'testuser', password: 'password123' })
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it('should handle login failure', async () => {
      vi.mocked(fetch).mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized'
      } as Response);

      await expect(client.login('invalid', 'wrong')).rejects.toThrow();
    });
  });

  describe('verifyToken', () => {
    it('should verify token with security service [REQ-008]', async () => {
      const mockResponse = {
        valid: true,
        user: {
          id: 'U-123-456-789',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      };
      vi.mocked(fetch).mockResolvedValue({
        ok: true,
        json: async () => mockResponse
      } as Response);

      const result = await client.verifyToken('jwt.token');

      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/v1/auth/verify`,
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ token: 'jwt.token' })
        })
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getUser', () => {
    it('should get user by ID with auth token', async () => {
      const mockUser = {
        id: 'U-123-456-789',
        username: 'testuser',
        role: 'CUSTOMER_SERVICE',
        isActive: true
      };
      vi.mocked(fetch).mockResolvedValue({
        ok: true,
        json: async () => mockUser
      } as Response);

      const result = await client.getUser('U-123-456-789', 'auth.token');

      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/v1/users/U-123-456-789`,
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Authorization': 'Bearer auth.token'
          })
        })
      );
      expect(result).toEqual(mockUser);
    });
  });

  describe('listUsers', () => {
    it('should list all users with auth token', async () => {
      const mockUsers = [
        { id: 'U-001-001-001', username: 'user1', role: 'CUSTOMER_SERVICE', isActive: true },
        { id: 'U-002-002-002', username: 'user2', role: 'BRANCH_MANAGER', isActive: true }
      ];
      vi.mocked(fetch).mockResolvedValue({
        ok: true,
        json: async () => mockUsers
      } as Response);

      const result = await client.listUsers('auth.token');

      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/v1/users`,
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Authorization': 'Bearer auth.token'
          })
        })
      );
      expect(result).toEqual(mockUsers);
    });
  });

  describe('createUser', () => {
    it('should create new user with auth token', async () => {
      const createData = {
        username: 'newuser',
        password: 'SecurePass123!',
        role: 'CUSTOMER_SERVICE' as const
      };
      const mockUser = {
        id: 'U-999-999-999',
        username: 'newuser',
        role: 'CUSTOMER_SERVICE',
        isActive: true
      };
      vi.mocked(fetch).mockResolvedValue({
        ok: true,
        json: async () => mockUser
      } as Response);

      const result = await client.createUser(createData, 'auth.token');

      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/v1/users`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer auth.token',
            'Content-Type': 'application/json'
          }),
          body: JSON.stringify(createData)
        })
      );
      expect(result).toEqual(mockUser);
    });
  });

  describe('updateUser', () => {
    it('should update user with auth token', async () => {
      const updateData = { username: 'updatedname' };
      const mockUser = {
        id: 'U-123-456-789',
        username: 'updatedname',
        role: 'CUSTOMER_SERVICE',
        isActive: true
      };
      vi.mocked(fetch).mockResolvedValue({
        ok: true,
        json: async () => mockUser
      } as Response);

      const result = await client.updateUser('U-123-456-789', updateData, 'auth.token');

      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/v1/users/U-123-456-789`,
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify(updateData)
        })
      );
      expect(result).toEqual(mockUser);
    });
  });

  describe('deactivateUser', () => {
    it('should deactivate user with auth token', async () => {
      vi.mocked(fetch).mockResolvedValue({
        ok: true,
        json: async () => ({})
      } as Response);

      await client.deactivateUser('U-123-456-789', 'auth.token');

      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/v1/users/U-123-456-789`,
        expect.objectContaining({
          method: 'DELETE',
          headers: expect.objectContaining({
            'Authorization': 'Bearer auth.token'
          })
        })
      );
    });
  });

  describe('refresh', () => {
    it('should refresh token', async () => {
      const mockResponse = {
        token: 'new.jwt.token',
        user: {
          id: 'U-123-456-789',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      };
      vi.mocked(fetch).mockResolvedValue({
        ok: true,
        json: async () => mockResponse
      } as Response);

      const result = await client.refresh('old.jwt.token');

      expect(fetch).toHaveBeenCalledWith(
        `${baseUrl}/api/v1/auth/refresh`,
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ token: 'old.jwt.token' })
        })
      );
      expect(result).toEqual(mockResponse);
    });
  });
});