import { vi } from 'vitest';
import type { SecurityClient } from '@fakebank/security-client';
import type { TokenVerificationResponse, LoginResponse, UserInfo } from '@fakebank/security-client';

export const createMockSecurityClient = (): SecurityClient => {
  const mockUsers = {
    analyst1: { id: '1', username: 'analyst1', role: 'INFORMATION', isActive: true },
    cs_agent1: { id: '2', username: 'cs_agent1', role: 'CUSTOMER_SERVICE', isActive: true },
    manager1: { id: '3', username: 'manager1', role: 'BRANCH_MANAGER', isActive: true },
    admin: { id: '4', username: 'admin', role: 'SUPERVISOR', isActive: true }
  };

  const mockTokens = new Map<string, UserInfo>();
  
  // Pre-populate some test tokens
  mockTokens.set('test-info-token', mockUsers.analyst1);
  mockTokens.set('test-cs-token', mockUsers.cs_agent1);
  mockTokens.set('test-manager-token', mockUsers.manager1);
  mockTokens.set('test-admin-token', mockUsers.admin);

  return {
    login: vi.fn(async (username: string, password: string): Promise<LoginResponse> => {
      const user = mockUsers[username as keyof typeof mockUsers];
      if (!user || !password.includes('123')) {
        throw new Error('Invalid credentials');
      }
      const token = `test-${user.role.toLowerCase()}-token`;
      mockTokens.set(token, user);
      return { token, user };
    }),

    verifyToken: vi.fn(async (token: string): Promise<TokenVerificationResponse> => {
      const user = mockTokens.get(token);
      if (!user) {
        return { valid: false, error: 'Invalid token' };
      }
      return { valid: true, user };
    }),

    checkHealth: vi.fn(async () => ({
      status: 'healthy' as const,
      service: 'security-service',
      timestamp: new Date().toISOString()
    }))
  } as unknown as SecurityClient;
};

export const mockSecurityClientDown = (): SecurityClient => {
  return {
    login: vi.fn().mockRejectedValue(new Error('Service unavailable')),
    verifyToken: vi.fn().mockRejectedValue(new Error('Service unavailable')),
    checkHealth: vi.fn().mockRejectedValue(new Error('Service unavailable'))
  } as unknown as SecurityClient;
};