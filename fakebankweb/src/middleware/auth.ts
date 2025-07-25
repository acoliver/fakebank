import { NextRequest, NextResponse } from 'next/server';
import { getAuthService } from '@services/AuthService';
import { logger } from '@utils/logger';

export interface AuthenticatedRequest extends NextRequest {
  user?: {
    id: string;
    username: string;
    roles: string[];
  };
}

/**
 * Authentication middleware
 */
export async function authenticate(req: NextRequest): Promise<{ user?: any; error?: NextResponse }> {
  try {
    const authHeader = req.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return {
        error: NextResponse.json(
          { error: 'Missing or invalid authorization header' },
          { status: 401 }
        )
      };
    }
    
    const token = authHeader.substring(7);
    const authService = getAuthService();
    
    // Validate token
    const isValid = await authService.securityClient.validateToken(token);
    if (!isValid) {
      return {
        error: NextResponse.json(
          { error: 'Invalid or expired token' },
          { status: 401 }
        )
      };
    }
    
    // Get user info
    const user = await authService.securityClient.getCurrentUser(token);
    if (!user) {
      return {
        error: NextResponse.json(
          { error: 'User not found' },
          { status: 401 }
        )
      };
    }
    
    return {
      user: {
        id: user.id,
        username: user.username,
        roles: user.roles.map(r => r.name),
        token
      }
    };
  } catch (error) {
    logger.error('Authentication failed', { error });
    return {
      error: NextResponse.json(
        { error: 'Authentication failed' },
        { status: 401 }
      )
    };
  }
}

/**
 * Role-based access control middleware
 */
export function requireRole(...roles: string[]) {
  return async (req: NextRequest): Promise<{ user?: any; error?: NextResponse }> => {
    const authResult = await authenticate(req);
    
    if (authResult.error) {
      return authResult;
    }
    
    const userRoles = authResult.user?.roles || [];
    const hasRequiredRole = roles.some(role => userRoles.includes(role));
    
    if (!hasRequiredRole) {
      return {
        error: NextResponse.json(
          { error: 'Insufficient permissions' },
          { status: 403 }
        )
      };
    }
    
    return authResult;
  };
}

/**
 * Audit logging middleware
 */
export async function auditLog(
  req: NextRequest,
  user: any,
  action: string,
  resource: string,
  resourceId?: string
) {
  try {
    const { getAuditService } = await import('@services/AuditService');
    const auditService = getAuditService();
    
    await auditService.logEvent({
      userId: user.id,
      username: user.username,
      action,
      resource,
      resourceId,
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      userAgent: req.headers.get('user-agent') || undefined
    });
  } catch (error) {
    logger.error('Failed to log audit event', { error });
  }
}