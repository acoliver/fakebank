import { beforeAll, afterAll, afterEach, vi } from 'vitest';
import { Config } from '../src/config';

// Mock the security client before any tests run
vi.mock('@fakebank/security-client', async () => {
  const { createMockSecurityClient } = await import('./mocks/securityClient');
  return {
    SecurityClient: vi.fn().mockImplementation(() => createMockSecurityClient())
  };
});

beforeAll(() => {
  // Global test setup
  // Disable rate limiting in tests
  process.env.RATE_LIMIT_MAX = '10000';
  process.env.RATE_LIMIT_WINDOW_MS = '1';
  
  // Set test environment
  process.env.NODE_ENV = 'test';
  
  // Set security service URL for tests
  process.env.SECURITY_SERVICE_URL = 'http://localhost:3001';
  
  // Set test database path
  process.env.DATABASE_PATH = ':memory:';
  
  // Set encryption key for SSN
  process.env.SSN_ENCRYPTION_KEY = 'test-encryption-key';
  
  // Reset config to pick up new env vars
  Config.reset();
});

afterEach(() => {
  // Clean up after each test
});

afterAll(() => {
  // Global test teardown
});