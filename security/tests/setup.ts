import { beforeAll, afterAll, beforeEach, vi } from 'vitest';

// Mock the database connection module
vi.mock('../src/database/connection.js', () => ({
  AppDataSource: {
    getRepository: vi.fn(),
    initialize: vi.fn().mockResolvedValue(undefined),
    isInitialized: true
  },
  initializeDatabase: vi.fn().mockResolvedValue(undefined)
}));

// Mock database seed
vi.mock('../src/database/seed.js', () => ({
  seedDatabase: vi.fn().mockResolvedValue(undefined)
}));

beforeAll(() => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-secret-key-for-testing-purposes-only';
  process.env.DATABASE_PATH = ':memory:';
  process.env.LOG_LEVEL = 'error';
});

beforeEach(() => {
  // Clear any mocks or reset state before each test
});

afterAll(() => {
  // Cleanup after all tests
});