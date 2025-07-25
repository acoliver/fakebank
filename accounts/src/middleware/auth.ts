import { Request, Response, NextFunction } from 'express';
import { SecurityService } from '@services/SecurityService';
import { UnauthorizedError, ForbiddenError } from '@utils/errors';
import { UserRole } from '@app-types/security.types';
import { logger } from '@utils/logger';

const securityService = new SecurityService();

export interface AuthenticatedRequest extends Request {
  user?: {
    sub: string;
    username: string;
    roles: UserRole[];
  };
}

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = await securityService.extractTokenFromHeader(req.headers.authorization);
    
    if (!token) {
      throw new UnauthorizedError('No token provided');
    }

    const validation = await securityService.validateToken(token);
    
    if (!validation.valid || !validation.payload) {
      throw new UnauthorizedError(validation.error || 'Invalid token');
    }

    req.user = validation.payload;
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      res.status(401).json({ error: error.message });
    } else {
      logger.error('Authentication error', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
};

export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const hasRole = req.user.roles.some(role => allowedRoles.includes(role));
    
    if (!hasRole) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    next();
  };
};