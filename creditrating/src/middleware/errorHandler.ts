import { Request, Response, NextFunction } from 'express';
import { ValidationError, AuthenticationError, AuthorizationError, NotFoundError, NotYetImplemented } from '@utils/errors';
import { logger } from '@utils/logger';

interface ErrorResponse {
  error: {
    message: string;
    type: string;
    timestamp: string;
  };
}

export function errorHandler(
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  logger.error('Error handling request', error);

  const response: ErrorResponse = {
    error: {
      message: error.message,
      type: error.name,
      timestamp: new Date().toISOString()
    }
  };

  if (error instanceof ValidationError) {
    res.status(400).json(response);
  } else if (error instanceof AuthenticationError) {
    res.status(401).json(response);
  } else if (error instanceof AuthorizationError) {
    res.status(403).json(response);
  } else if (error instanceof NotFoundError) {
    res.status(404).json(response);
  } else if (error instanceof NotYetImplemented) {
    res.status(501).json(response);
  } else {
    response.error.message = 'Internal server error';
    response.error.type = 'InternalError';
    res.status(500).json(response);
  }
}