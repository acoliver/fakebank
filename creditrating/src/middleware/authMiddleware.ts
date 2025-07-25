import { Request, Response, NextFunction } from 'express';
import { AuthenticationError, AuthorizationError } from '@utils/errors';
import { logger } from '@utils/logger';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: string;
  };
}

const ALLOWED_ROLES = ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR'];

export function createAuthMiddleware(securityClient: any): (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void> {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AuthenticationError('Missing or invalid authorization header');
      }

      const token = authHeader.substring(7);
      
      try {
        const verificationResponse = await securityClient.verifyToken(token);
        
        if (!verificationResponse.valid || !verificationResponse.user) {
          throw new AuthenticationError('Invalid token');
        }
        
        const user = verificationResponse.user;
        
        if (!user.isActive) {
          throw new AuthorizationError('User account is inactive');
        }

        const hasAllowedRole = ALLOWED_ROLES.includes(user.role);
        
        if (!hasAllowedRole) {
          throw new AuthorizationError(`User must have one of the following roles: ${ALLOWED_ROLES.join(', ')}`);
        }

        req.user = {
          id: user.id,
          username: user.username,
          role: user.role
        };
        next();
      } catch (error) {
        if (error instanceof AuthenticationError || error instanceof AuthorizationError) {
          throw error;
        }
        logger.error('Token validation failed', error);
        throw new AuthenticationError('Token validation failed');
      }
    } catch (error) {
      next(error);
    }
  };
}