import { describe, it, expect } from 'vitest';
import { RateLimiterMiddleware } from '../../../src/middleware/rateLimiter';

describe('RateLimiterMiddleware', () => {
  describe('create', () => {
    it('should create rate limiter middleware', () => {
      // REQ-013: Rate limiting to prevent accidental DoS
      const middleware = RateLimiterMiddleware.create();
      
      expect(middleware).toBeDefined();
      expect(typeof middleware).toBe('function');
    });

    it('should return express-rate-limit middleware', () => {
      const middleware = RateLimiterMiddleware.create();
      
      // Check that it has the properties of express-rate-limit middleware
      expect(middleware.name).toBe('rateLimit');
    });
  });
});