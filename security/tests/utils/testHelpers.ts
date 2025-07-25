import { User } from '@models/User.js';
import { UserRole } from '../../src/types/index.js';

export function createMockUser(overrides?: Partial<User>): User {
  const user = new User();
  user.id = overrides?.id || 'U-123-456-789';
  user.username = overrides?.username || 'testuser';
  user.passwordHash = overrides?.passwordHash || '$2b$10$abcdefghijklmnopqrstuvwxyz';
  user.role = overrides?.role || 'CUSTOMER_SERVICE';
  user.isActive = overrides?.isActive ?? true;
  user.createdAt = overrides?.createdAt || new Date('2024-01-01');
  user.updatedAt = overrides?.updatedAt || new Date('2024-01-01');
  user.lastLoginAt = overrides?.lastLoginAt;
  return user;
}

export function createAuthHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

export const TEST_JWT_SECRET = 'test-secret-key-for-testing-purposes-only';
export const TEST_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test';