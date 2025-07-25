// Mock security client for standalone deployment
export interface SecurityClientConfig {
  baseUrl: string;
}

export class SecurityClient {
  constructor(_config: SecurityClientConfig) {}

  async verifyToken(token: string): Promise<{ valid: boolean; user?: any }> {
    // Mock implementation - accepts test tokens
    if (token === 'test-token-customer-service') {
      return {
        valid: true,
        user: {
          id: 'test-user-1',
          username: 'testuser',
          role: 'CUSTOMER_SERVICE',
          isActive: true
        }
      };
    }
    
    if (token === 'test-token-branch-manager') {
      return {
        valid: true,
        user: {
          id: 'test-user-2',
          username: 'manager',
          role: 'BRANCH_MANAGER',
          isActive: true
        }
      };
    }

    if (token === 'test-token-supervisor') {
      return {
        valid: true,
        user: {
          id: 'test-user-3',
          username: 'supervisor',
          role: 'SUPERVISOR',
          isActive: true
        }
      };
    }

    return { valid: false };
  }
}