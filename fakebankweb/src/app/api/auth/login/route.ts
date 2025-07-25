import { NextRequest, NextResponse } from 'next/server';
import { getAuthService } from '@services/AuthService';
import { getAuditService } from '@services/AuditService';
import { logger } from '@utils/logger';
import { z } from 'zod';

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    // Validate request
    const validation = loginSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.flatten() },
        { status: 400 }
      );
    }
    
    const { username, password } = validation.data;
    const authService = getAuthService();
    const auditService = getAuditService();
    
    try {
      // Attempt login
      const response = await authService.login({ username, password });
      
      // Log successful login
      await auditService.logAuthEvent({
        userId: response.user.id,
        username: response.user.username,
        action: 'login',
        success: true,
        ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
        userAgent: req.headers.get('user-agent') || undefined
      });
      
      // Set cookies
      const res = NextResponse.json(response);
      res.cookies.set('auth-token', response.token.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: response.token.expiresIn
      });
      res.cookies.set('refresh-token', response.token.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 // 7 days
      });
      
      return res;
    } catch (error) {
      // Log failed login
      await auditService.logAuthEvent({
        username,
        action: 'login_failed',
        success: false,
        ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
        userAgent: req.headers.get('user-agent') || undefined,
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      });
      
      logger.error('Login failed', { error, username });
      
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }
  } catch (error) {
    logger.error('Login endpoint error', { error });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}