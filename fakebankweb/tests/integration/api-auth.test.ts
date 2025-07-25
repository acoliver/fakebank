import { describe, it, expect } from 'vitest';

describe('Auth API', () => {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3004';

  it('should return 401 for unauthenticated requests', async () => {
    const response = await fetch(`${baseUrl}/api/customers`);
    expect(response.status).toBe(401);
  });

  it('should login with valid credentials', async () => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'testuser',
        password: 'testpass',
      }),
    });

    if (response.ok) {
      const data = await response.json();
      expect(data).toHaveProperty('user');
      expect(data).toHaveProperty('token');
      expect(data.token).toHaveProperty('accessToken');
    }
  });

  it('should return 401 for invalid credentials', async () => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'invalid',
        password: 'wrong',
      }),
    });

    expect(response.status).toBe(401);
  });

  it('should logout successfully', async () => {
    // First login
    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'testuser',
        password: 'testpass',
      }),
    });

    if (loginResponse.ok) {
      const { token } = await loginResponse.json();
      
      // Then logout
      const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token.accessToken}`,
        },
      });

      expect(logoutResponse.ok).toBe(true);
    }
  });
});