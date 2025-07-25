import type { Request, Response, NextFunction } from 'express';
import { ValidationError, NotFoundError, UnauthorizedError, ConflictError } from '@utils/errors';
import { logger } from '@utils/logger';
import type { ApiResponse } from '@shared/types';

export class ErrorHandlerMiddleware {
  public static handle(error: Error, req: Request, res: Response, _next: NextFunction): void {
    logger.error('Error handled:', {
      error: error.message,
      stack: error.stack,
      path: req.path,
      method: req.method
    });

    if (error instanceof ValidationError) {
      const response: ApiResponse<null> = {
        success: false,
        error: {
          message: error.message,
          ...(error.field && { field: error.field })
        }
      };
      res.status(400).json(response);
      return;
    }

    if (error instanceof NotFoundError) {
      const response: ApiResponse<null> = {
        success: false,
        error: {
          message: error.message
        }
      };
      res.status(404).json(response);
      return;
    }

    if (error instanceof UnauthorizedError) {
      const response: ApiResponse<null> = {
        success: false,
        error: {
          message: error.message
        }
      };
      res.status(401).json(response);
      return;
    }

    if (error instanceof ConflictError) {
      const response: ApiResponse<null> = {
        success: false,
        error: {
          message: error.message
        }
      };
      res.status(409).json(response);
      return;
    }

    const response: ApiResponse<null> = {
      success: false,
      error: {
        message: 'Internal server error'
      }
    };
    res.status(500).json(response);
  }
}