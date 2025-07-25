import { Request, Response, NextFunction } from 'express';
import { logger, requestContext } from '@utils/logger';
import { v4 as uuidv4 } from 'uuid';
import { env } from '@utils/environment';

// Extend Express Request to include correlationId
declare global {
  namespace Express {
    interface Request {
      correlationId?: string;
    }
  }
}

export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const start = Date.now();
  
  // Get or generate correlation ID
  const correlationId = req.headers[env.CORRELATION_ID_HEADER] as string || uuidv4();
  req.correlationId = correlationId;
  
  // Add correlation ID to response headers
  res.setHeader(env.CORRELATION_ID_HEADER, correlationId);
  
  // Run the rest of the request in the context with correlation ID
  requestContext.run({ correlationId }, () => {
    const originalSend = res.send;
    res.send = function(data): Response {
      res.send = originalSend;
      const duration = Date.now() - start;
      
      logger.info('Request completed', {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        duration: `${duration}ms`,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        correlationId,
      });
      
      return res.send(data);
    };

    logger.info('Request received', {
      method: req.method,
      path: req.path,
      query: req.query,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });

    next();
  });
};