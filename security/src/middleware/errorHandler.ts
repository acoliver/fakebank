import { Request, Response, NextFunction } from 'express';
import { logger, sanitizeLogData } from '@utils/logger.js';
import { ValidationError, UnauthorizedError, NotFoundError, ConflictError } from '@utils/errors.js';
import { ZodError } from 'zod';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  logger.error('Error occurred:', sanitizeLogData({ 
    name: err.name, 
    message: err.message,
    stack: err.stack 
  }));

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation error',
      details: err.errors
    });
    return;
  }

  if (err instanceof ValidationError) {
    res.status(400).json({ error: err.message });
    return;
  }

  if (err instanceof UnauthorizedError) {
    res.status(401).json({ error: err.message });
    return;
  }

  if (err instanceof NotFoundError) {
    res.status(404).json({ error: err.message });
    return;
  }

  if (err instanceof ConflictError) {
    res.status(409).json({ error: err.message });
    return;
  }

  res.status(500).json({ error: 'Internal server error' });
}