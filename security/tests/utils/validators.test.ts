import { describe, it, expect } from 'vitest';
import { ZodError } from 'zod';
import {
  loginRequestSchema,
  createUserRequestSchema,
  updateUserRequestSchema,
  tokenVerificationRequestSchema,
  validateRequest
} from '@utils/validators.js';

describe('validators', () => {
  describe('loginRequestSchema', () => {
    it('should validate valid login request', () => {
      const valid = { username: 'testuser', password: 'password123' };
      expect(() => loginRequestSchema.parse(valid)).not.toThrow();
    });

    it('should reject empty username', () => {
      const invalid = { username: '', password: 'password123' };
      expect(() => loginRequestSchema.parse(invalid)).toThrow(ZodError);
    });

    it('should reject missing password', () => {
      const invalid = { username: 'testuser' };
      expect(() => loginRequestSchema.parse(invalid)).toThrow(ZodError);
    });
  });

  describe('createUserRequestSchema', () => {
    it('should validate valid create user request [REQ-006]', () => {
      const valid = {
        username: 'newuser',
        password: 'SecurePass123!',
        role: 'CUSTOMER_SERVICE'
      };
      expect(() => createUserRequestSchema.parse(valid)).not.toThrow();
    });

    it('should accept all valid roles', () => {
      const roles = ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR', 'INFORMATION'];
      roles.forEach(role => {
        const request = { username: 'user', password: 'Pass123!', role };
        expect(() => createUserRequestSchema.parse(request)).not.toThrow();
      });
    });

    it('should reject invalid role', () => {
      const invalid = {
        username: 'newuser',
        password: 'SecurePass123!',
        role: 'INVALID_ROLE'
      };
      expect(() => createUserRequestSchema.parse(invalid)).toThrow(ZodError);
    });

    it('should reject short password', () => {
      const invalid = {
        username: 'newuser',
        password: 'short',
        role: 'CUSTOMER_SERVICE'
      };
      expect(() => createUserRequestSchema.parse(invalid)).toThrow(ZodError);
    });
  });

  describe('updateUserRequestSchema', () => {
    it('should validate partial update', () => {
      const valid = { username: 'updateduser' };
      expect(() => updateUserRequestSchema.parse(valid)).not.toThrow();
    });

    it('should validate update with all fields', () => {
      const valid = {
        username: 'updateduser',
        password: 'NewPass123!',
        role: 'BRANCH_MANAGER',
        isActive: false
      };
      expect(() => updateUserRequestSchema.parse(valid)).not.toThrow();
    });

    it('should reject empty update', () => {
      const invalid = {};
      expect(() => updateUserRequestSchema.parse(invalid)).toThrow(ZodError);
    });
  });

  describe('tokenVerificationRequestSchema', () => {
    it('should validate valid token request', () => {
      const valid = { token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test' };
      expect(() => tokenVerificationRequestSchema.parse(valid)).not.toThrow();
    });

    it('should reject empty token', () => {
      const invalid = { token: '' };
      expect(() => tokenVerificationRequestSchema.parse(invalid)).toThrow(ZodError);
    });
  });

  describe('validateRequest', () => {
    it('should return parsed data for valid input', () => {
      const data = { username: 'test', password: 'pass' };
      const result = validateRequest(loginRequestSchema, data);
      expect(result).toEqual(data);
    });

    it('should throw ZodError for invalid input', () => {
      const data = { username: '' };
      expect(() => validateRequest(loginRequestSchema, data)).toThrow(ZodError);
    });
  });
});