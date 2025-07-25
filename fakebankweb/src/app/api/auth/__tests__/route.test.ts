import { describe, it, expect, beforeEach, vi } from 'vitest';
import { POST as loginPOST } from '../login/route';
import { POST as logoutPOST } from '../logout/route';
import { POST as refreshPOST } from '../refresh/route';
import { getAuthService } from '@services/AuthService';
import { NextRequest } from 'next/server';

vi.mock('@services/AuthService');

describe('/api/auth', () => {
  let mockAuthService: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthService = {
      login: vi.fn(),
      logout: vi.fn(),
      refreshToken: vi.fn(),
    };
    (getAuthService as any).mockReturnValue(mockAuthService);
  });

  describe('POST /api/auth/login', () => {
    it('should authenticate user with valid credentials [REQ-001]', async () => {
      const mockResponse = {
        user: {
          id: 'user-123',
          username: 'testuser',
          roles: [{ name: 'CUSTOMER_SERVICE' }],
        },
        token: {
          accessToken: 'token',
          refreshToken: 'refresh',
          expiresIn: 3600,
        },
      };

      mockAuthService.login.mockResolvedValue(mockResponse);

      const request = new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: 'testuser',
          password: 'password123',
        }),
      });

      const response = await loginPOST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockResponse);
      expect(response.headers.get('Set-Cookie')).toContain('httpOnly');
    });

    it('should handle invalid credentials', async () => {
      mockAuthService.login.mockRejectedValue(new Error('Invalid credentials'));

      const request = new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: 'invalid',
          password: 'wrong',
        }),
      });

      const response = await loginPOST(request);

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should logout user and clear cookies', async () => {
      mockAuthService.logout.mockResolvedValue(undefined);

      const request = new NextRequest('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token',
        },
      });

      const response = await logoutPOST(request);

      expect(response.status).toBe(200);
      expect(response.headers.get('Set-Cookie')).toContain('Max-Age=0');
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should refresh authentication token', async () => {
      const mockNewToken = {
        accessToken: 'new-token',
        refreshToken: 'new-refresh',
        expiresIn: 3600,
      };

      mockAuthService.refreshToken.mockResolvedValue(mockNewToken);

      const request = new NextRequest('http://localhost:3000/api/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({
          refreshToken: 'old-refresh',
        }),
      });

      const response = await refreshPOST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockNewToken);
    });
  });
});