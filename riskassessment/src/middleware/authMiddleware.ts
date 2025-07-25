import { Request, Response, NextFunction } from 'express';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.js';
import { SecurityClient } from '@fakebank/security-client';
import config from '../config/index.js';
import { logger } from '../utils/logger.js';

// Type augmentation is in src/types/express.d.ts

const securityClient = new SecurityClient({
  baseUrl: config.services.securityServiceUrl
});

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.headers.authorization;
    
    if (!token) {
      throw new UnauthorizedError('No authorization token provided');
    }

    const validationResult = await securityClient.verifyToken(token);
    
    if (!validationResult.valid || !validationResult.user) {
      throw new UnauthorizedError('Invalid token');
    }
    
    req.user = {
      id: validationResult.user.id,
      permissions: (validationResult.user as any).permissions || []
    };
    
    logger.debug('User authenticated', { userId: req.user.id });
    
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      next(error);
    } else {
      logger.error('Authentication error', { error });
      next(new UnauthorizedError('Authentication failed'));
    }
  }
}

export function authorize(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('User not authenticated'));
    }

    const hasPermission = requiredPermissions.some(permission => 
      req.user?.permissions?.includes(permission)
    );

    if (!hasPermission) {
      return next(new ForbiddenError('Insufficient permissions'));
    }

    next();
  };
}