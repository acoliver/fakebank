import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { errorHandler } from '@middleware/errorHandler';
import { 
  ValidationError, 
  AuthenticationError, 
  AuthorizationError, 
  NotFoundError, 
  NotYetImplemented 
} from '@utils/errors';
import { logger } from '@utils/logger';

// Mock the logger module
vi.mock('@utils/logger', () => ({
  logger: {
    error: vi.fn()
  }
}));

describe('errorHandler', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    vi.clearAllMocks();
    mockReq = {};

    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn()
    };

    mockNext = vi.fn();

    // Mock console.error to prevent test output noise
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Error Type Handling', () => {
    it('should handle ValidationError with 400 status', () => {
      const error = new ValidationError('Invalid input data');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: {
          message: 'Invalid input data',
          type: 'ValidationError',
          timestamp: expect.any(String)
        }
      });
    });

    it('should handle AuthenticationError with 401 status', () => {
      const error = new AuthenticationError('Invalid credentials');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: {
          message: 'Invalid credentials',
          type: 'AuthenticationError',
          timestamp: expect.any(String)
        }
      });
    });

    it('should handle AuthorizationError with 403 status', () => {
      const error = new AuthorizationError('Insufficient permissions');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: {
          message: 'Insufficient permissions',
          type: 'AuthorizationError',
          timestamp: expect.any(String)
        }
      });
    });

    it('should handle NotFoundError with 404 status', () => {
      const error = new NotFoundError('Consumer not found');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: {
          message: 'Consumer not found',
          type: 'NotFoundError',
          timestamp: expect.any(String)
        }
      });
    });

    it('should handle NotYetImplemented with 501 status', () => {
      const error = new NotYetImplemented('Feature coming soon');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(501);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: {
          message: 'Feature not yet implemented: Feature coming soon',
          type: 'NotYetImplemented',
          timestamp: expect.any(String)
        }
      });
    });

    it('should handle generic errors with 500 status', () => {
      const error = new Error('Something went wrong');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: {
          message: 'Internal server error',
          type: 'InternalError',
          timestamp: expect.any(String)
        }
      });
    });
  });

  describe('Security', () => {
    it('should not expose internal error details', () => {
      const error = new Error('Database connection failed at host:192.168.1.100');
      
      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.error.message).toBe('Internal server error');
      expect(response.error.message).not.toContain('192.168.1.100');
    });

    it('should not expose stack traces', () => {
      const error = new Error('Test error');
      error.stack = 'Error: Test error\n    at someFunction (/path/to/file.js:10:5)';

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.error.stack).toBeUndefined();
      expect(JSON.stringify(response)).not.toContain('/path/to/file.js');
    });

    it('should log sensitive errors without exposing them', () => {
      const error = new Error('Password: secret123 is invalid');
      
      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      // Error should be logged (check console.error was called)
      expect(console.error).toHaveBeenCalledWith('Error handling request', error);

      // But response should not contain sensitive info
      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.error.message).not.toContain('secret123');
    });
  });

  describe('Response Format', () => {
    it('should include timestamp in ISO format', () => {
      const error = new ValidationError('Test error');
      const beforeCall = new Date();

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      const afterCall = new Date();
      const response = (mockRes.json as any).mock.calls[0][0];
      const timestamp = new Date(response.error.timestamp);

      expect(response.error.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      expect(timestamp.getTime()).toBeGreaterThanOrEqual(beforeCall.getTime());
      expect(timestamp.getTime()).toBeLessThanOrEqual(afterCall.getTime());
    });

    it('should have consistent error response structure', () => {
      const errors = [
        new ValidationError('Validation failed'),
        new AuthenticationError('Auth failed'),
        new AuthorizationError('Authz failed'),
        new NotFoundError('Not found'),
        new NotYetImplemented('Not implemented'),
        new Error('Generic error')
      ];

      errors.forEach(error => {
        (mockRes.json as any).mockClear();
        (mockRes.status as any).mockClear();

        errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

        const response = (mockRes.json as any).mock.calls[0][0];
        expect(response).toHaveProperty('error');
        expect(response.error).toHaveProperty('message');
        expect(response.error).toHaveProperty('type');
        expect(response.error).toHaveProperty('timestamp');
        expect(Object.keys(response.error)).toHaveLength(3);
      });
    });
  });

  describe('Error Types', () => {
    it('should preserve custom error messages', () => {
      const customErrors = [
        { error: new ValidationError('SSN format is invalid'), expectedMessage: 'SSN format is invalid' },
        { error: new AuthenticationError('Token expired'), expectedMessage: 'Token expired' },
        { error: new AuthorizationError('Admin access required'), expectedMessage: 'Admin access required' },
        { error: new NotFoundError('Credit report not found'), expectedMessage: 'Credit report not found' }
      ];

      customErrors.forEach(({ error, expectedMessage }) => {
        (mockRes.json as any).mockClear();

        errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

        const response = (mockRes.json as any).mock.calls[0][0];
        expect(response.error.message).toBe(expectedMessage);
      });
    });

    it('should use default messages when not provided', () => {
      const error = new AuthenticationError();

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response.error.message).toBe('Authentication required');
    });
  });

  describe('Edge Cases', () => {
    it('should handle null error', () => {
      const error: any = null;

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: {
          message: 'Internal server error',
          type: 'InternalError',
          timestamp: expect.any(String)
        }
      });
    });

    it('should handle undefined error', () => {
      const error: any = undefined;

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
    });

    it('should handle error objects without message', () => {
      const error = {} as Error;

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: {
          message: 'Internal server error',
          type: 'InternalError',
          timestamp: expect.any(String)
        }
      });
    });

    it('should handle errors with custom status codes', () => {
      const error: any = new Error('Custom error');
      error.status = 418; // I'm a teapot
      error.name = 'TeapotError';

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      // Should default to 500 for unknown error types
      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: {
          message: 'Internal server error',
          type: 'InternalError',
          timestamp: expect.any(String)
        }
      });
    });
  });

  describe('Logging', () => {
    it('should log all errors', () => {
      const errors = [
        new ValidationError('Validation error'),
        new AuthenticationError('Auth error'),
        new Error('Generic error')
      ];

      errors.forEach(error => {
        vi.clearAllMocks();
        
        errorHandler(error, mockReq as Request, mockRes as Response, mockNext);
        
        expect(logger.error).toHaveBeenCalledWith('Error handling request', error);
      });
    });

    it('should not call next middleware', () => {
      const error = new Error('Test error');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalled();
    });
  });
});