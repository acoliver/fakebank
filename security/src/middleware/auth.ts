import { Request, Response, NextFunction } from 'express';
import { UserInfo, UserRole } from '../types/index.js';
import { UnauthorizedError } from '@utils/errors.js';
import { TokenService } from '@services/TokenService.js';

// Extend Express Request type
declare module 'express-serve-static-core' {
  interface Request {
    user?: UserInfo;
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7);
    const tokenService = new TokenService();
    
    try {
      const payload = tokenService.verifyToken(token);
      
      // Attach user info to request
      req.user = {
        id: payload.userId,
        username: payload.username,
        role: payload.role,
        isActive: true
      };
      
      next();
    } catch (error) {
      throw new UnauthorizedError('Invalid or expired token');
    }
  } catch (error) {
    next(error);
  }
}

export function authorize(...roles: UserRole[]): (req: Request, res: Response, next: NextFunction) => void {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }

      if (!roles.includes(req.user.role)) {
        throw new UnauthorizedError('Insufficient permissions');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}