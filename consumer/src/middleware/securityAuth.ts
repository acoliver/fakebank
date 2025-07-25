import type { Request, Response, NextFunction } from 'express';
import { SecurityClient } from '@fakebank/security-client';
import { Config } from '../config/index';
import { logger } from '../utils/logger';
import { TokenCache } from '../utils/tokenCache';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        username: string;
        role: string;
      };
    }
  }
}

interface CachedUser {
  id: string;
  username: string;
  role: string;
}

export class SecurityAuthMiddleware {
  private static instance: SecurityAuthMiddleware | null = null;
  private securityClient: SecurityClient;
  private cache: TokenCache<CachedUser>;
  
  private constructor() {
    const config = Config.get();
    this.securityClient = new SecurityClient({
      baseUrl: config.security.securityServiceUrl,
      timeout: 5000 // 5 second timeout
    });
    this.cache = new TokenCache<CachedUser>(5 * 60 * 1000); // 5 minute TTL
  }
  
  public static getInstance(): SecurityAuthMiddleware {
    if (!this.instance) {
      this.instance = new SecurityAuthMiddleware();
    }
    return this.instance;
  }
  
  public authenticate(requiredAccess?: 'read' | 'write' | 'purge' | 'ssn_update') {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const token = this.extractToken(req.headers.authorization);
        
        if (!token) {
          res.status(401).json({
            success: false,
            error: { message: 'No authorization token provided' }
          });
          return;
        }
        
        // Check cache first
        const cached = this.cache.get(token);
        if (cached) {
          req.user = cached;
          if (this.checkPermission(cached.role, requiredAccess)) {
            next();
          } else {
            res.status(403).json({
              success: false,
              error: { message: 'Insufficient permissions' }
            });
          }
          return;
        }
        
        // Verify with security service
        try {
          const result = await this.securityClient.verifyToken(token);
          
          if (result.valid && result.user) {
            const user = {
              id: result.user.id,
              username: result.user.username,
              role: result.user.role
            };
            
            // Cache the result
            this.cache.set(token, user);
            req.user = user;
            
            if (this.checkPermission(user.role, requiredAccess)) {
              next();
            } else {
              res.status(403).json({
                success: false,
                error: { message: 'Insufficient permissions' }
              });
            }
          } else {
            res.status(401).json({
              success: false,
              error: { message: 'Invalid token' }
            });
          }
        } catch (error) {
          // Fast fail if security service is down
          logger.error('Security service error', { error });
          res.status(503).json({
            success: false,
            error: { message: 'Authentication service unavailable' }
          });
        }
      } catch (error) {
        logger.error('Authentication middleware error', { error });
        res.status(500).json({
          success: false,
          error: { message: 'Internal server error' }
        });
      }
    };
  }
  
  private extractToken(authHeader: string | undefined): string | null {
    if (!authHeader) {
      return null;
    }
    
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }
    
    return parts[1] || null;
  }
  
  private checkPermission(userRole: string, requiredAccess?: string): boolean {
    if (!requiredAccess) {
      return true; // No specific permission required
    }
    
    const roleHierarchy: Record<string, string[]> = {
      'INFORMATION': ['read'],
      'CUSTOMER_SERVICE': ['read', 'write'],
      'BRANCH_MANAGER': ['read', 'write'],
      'SUPERVISOR': ['read', 'write', 'purge', 'ssn_update']
    };
    
    return roleHierarchy[userRole]?.includes(requiredAccess) ?? false;
  }
  
  public destroy(): void {
    this.cache.destroy();
  }
}