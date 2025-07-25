import { beforeAll, afterAll, afterEach } from 'vitest';
import { vi } from 'vitest';

// Mock environment variables
beforeAll(() => {
  process.env.NODE_ENV = 'test';
  process.env.PORT = '3009';
  process.env.SERVICE_NAME = 'risk-assessment';
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/risk_assessment_test';
  process.env.SECURITY_SERVICE_URL = 'http://localhost:3005';
  process.env.CONSUMER_SERVICE_URL = 'http://localhost:3001';
  process.env.ACCOUNT_SERVICE_URL = 'http://localhost:3002';
  process.env.CREDIT_RATING_SERVICE_URL = 'http://localhost:3007';
  process.env.LOG_LEVEL = 'error';
});

// Clear all mocks after each test
afterEach(() => {
  vi.clearAllMocks();
});

// Cleanup
afterAll(() => {
  vi.restoreAllMocks();
});