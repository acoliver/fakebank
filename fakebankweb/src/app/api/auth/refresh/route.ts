import { NextRequest, NextResponse } from 'next/server';
import { getAuthService } from '@services/AuthService';
import { getAuditService } from '@services/AuditService';
import { logger } from '@utils/logger';
import { z } from 'zod';

const refreshSchema = z.object({
  refreshToken: z.string().min(1)
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    // Validate request
    const validation = refreshSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.flatten() },
        { status: 400 }
      );
    }
    
    const { refreshToken } = validation.data;
    const authService = getAuthService();
    const auditService = getAuditService();
    
    try {
      // Set the refresh token in auth service
      authService.token = {
        accessToken: '',
        refreshToken,
        tokenType: 'Bearer',
        expiresIn: 3600
      };
      
      // Refresh token
      const newToken = await authService.refreshToken();
      
      // Get current user for audit
      const user = await authService.getCurrentUser();
      
      if (user) {
        // Log token refresh
        await auditService.logAuthEvent({
          userId: user.id,
          username: user.username,
          action: 'token_refresh',
          success: true,
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
          userAgent: req.headers.get('user-agent') || undefined
        });
      }
      
      return NextResponse.json(newToken);
    } catch (error) {
      logger.error('Token refresh failed', { error });
      
      return NextResponse.json(
        { error: 'Invalid refresh token' },
        { status: 401 }
      );
    }
  } catch (error) {
    logger.error('Refresh endpoint error', { error });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}