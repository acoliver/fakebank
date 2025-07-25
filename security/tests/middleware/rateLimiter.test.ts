import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { loginRateLimiter } from '@middleware/rateLimiter.js';
import { config } from '@config/index.js';

vi.mock('express-rate-limit');
vi.mock('@config/index.js', () => ({
  config: {
    rateLimit: {
      windowMs: 60000,
      max: 5
    }
  }
}));

describe('rateLimiter middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should configure rate limiter with correct settings [REQ-013]', async () => {
    const mockRateLimiter = vi.fn();
    vi.mocked(rateLimit).mockReturnValue(mockRateLimiter as any);

    // Import module to trigger rate limiter creation
    vi.resetModules();
    await import('@middleware/rateLimiter.js');

    expect(rateLimit).toHaveBeenCalledWith({
      windowMs: 60000, // 1 minute
      max: 5, // 5 attempts
      message: 'Too many login attempts, please try again later',
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: expect.any(Function)
    });
  });

  it('should use IP address as rate limit key', async () => {
    let keyGeneratorFn: any;
    vi.mocked(rateLimit).mockImplementation((options: any) => {
      keyGeneratorFn = options.keyGenerator;
      return vi.fn() as any;
    });

    vi.resetModules();
    await import('@middleware/rateLimiter.js');

    const mockReq = {
      headers: {},
      socket: { remoteAddress: '192.168.1.1' }
    } as Partial<Request>;

    const key = keyGeneratorFn(mockReq);
    expect(key).toBe('192.168.1.1');
  });

  it('should use forwarded IP if available', async () => {
    let keyGeneratorFn: any;
    vi.mocked(rateLimit).mockImplementation((options: any) => {
      keyGeneratorFn = options.keyGenerator;
      return vi.fn() as any;
    });

    vi.resetModules();
    await import('@middleware/rateLimiter.js');

    const mockReq = {
      headers: { 'x-forwarded-for': '10.0.0.1, 192.168.1.1' },
      socket: { remoteAddress: '192.168.1.1' }
    } as Partial<Request>;

    const key = keyGeneratorFn(mockReq);
    expect(key).toBe('10.0.0.1');
  });

  it('should return unknown for missing IP', async () => {
    let keyGeneratorFn: any;
    vi.mocked(rateLimit).mockImplementation((options: any) => {
      keyGeneratorFn = options.keyGenerator;
      return vi.fn() as any;
    });

    vi.resetModules();
    await import('@middleware/rateLimiter.js');

    const mockReq = {
      headers: {},
      socket: {}
    } as Partial<Request>;

    const key = keyGeneratorFn(mockReq);
    expect(key).toBe('unknown');
  });
});