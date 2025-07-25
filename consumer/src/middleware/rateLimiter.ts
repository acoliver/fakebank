import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';
import { Config } from '../config/index';
import { logger } from '../utils/logger';

export class RateLimiterMiddleware {
  public static create(): RateLimitRequestHandler {
    const config = Config.get();
    
    return rateLimit({
      windowMs: config.rateLimit.windowMs,
      max: config.rateLimit.max,
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => {
        // Use API key from authorization header if present, otherwise IP
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          return authHeader;
        }
        return req.ip || 'unknown';
      },
      handler: (req, res) => {
        logger.warn('Rate limit exceeded', {
          ip: req.ip,
          path: req.path,
          authorization: req.headers.authorization ? 'present' : 'absent'
        });
        
        res.status(429).json({
          success: false,
          error: {
            message: 'Too many requests, please try again later.'
          }
        });
      },
      skip: (_req, res) => {
        // Allow tests to control rate limiting via environment variable
        if (Config.get().env === 'test' && process.env['ENABLE_RATE_LIMIT_IN_TESTS'] !== 'true') {
          return true;
        }
        // Skip rate limiting for successful requests in development
        if (Config.get().env === 'development') {
          return res.statusCode < 400;
        }
        return false;
      }
    });
  }
}