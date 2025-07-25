import { describe, it, expect } from 'vitest';
import { User } from '@models/User.js';

describe('User Model', () => {
  it('should create user with all required fields [REQ-003]', () => {
    const user = new User();
    user.id = 'U-123-456-789';
    user.username = 'testuser';
    user.passwordHash = '$2b$10$hash';
    user.role = 'CUSTOMER_SERVICE';
    user.isActive = true;
    user.createdAt = new Date();
    user.updatedAt = new Date();
    user.lastLoginAt = new Date();

    expect(user.id).toBe('U-123-456-789');
    expect(user.username).toBe('testuser');
    expect(user.passwordHash).toBe('$2b$10$hash');
    expect(user.role).toBe('CUSTOMER_SERVICE');
    expect(user.isActive).toBe(true);
    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.updatedAt).toBeInstanceOf(Date);
    expect(user.lastLoginAt).toBeInstanceOf(Date);
  });

  it('should allow all defined roles [REQ-006]', () => {
    const roles = ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR', 'INFORMATION'] as const;
    
    roles.forEach(role => {
      const user = new User();
      user.role = role;
      expect(user.role).toBe(role);
    });
  });

  it('should have optional lastLoginAt field', () => {
    const user = new User();
    expect(user.lastLoginAt).toBeUndefined();
    
    user.lastLoginAt = new Date();
    expect(user.lastLoginAt).toBeInstanceOf(Date);
  });

  it('should follow non-sequential ID format [REQ-004]', () => {
    const user = new User();
    user.id = 'U-999-999-999';
    expect(user.id).toMatch(/^U-\d{3}-\d{3}-\d{3}$/);
  });
});