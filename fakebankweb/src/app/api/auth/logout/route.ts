import { NextRequest, NextResponse } from 'next/server';
import { getAuthService } from '@services/AuthService';
import { getAuditService } from '@services/AuditService';
import { authenticate } from '@middleware/auth';
import { logger } from '@utils/logger';

export async function POST(req: NextRequest) {
  try {
    const authResult = await authenticate(req);
    
    if (authResult.error) {
      return authResult.error;
    }
    
    const authService = getAuthService();
    const auditService = getAuditService();
    
    // Log logout event
    await auditService.logAuthEvent({
      userId: authResult.user!.id,
      username: authResult.user!.username,
      action: 'logout',
      success: true,
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      userAgent: req.headers.get('user-agent') || undefined
    });
    
    // Perform logout
    await authService.logout();
    
    // Clear cookies
    const res = NextResponse.json({ message: 'Logged out successfully' });
    res.cookies.set('auth-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0
    });
    res.cookies.set('refresh-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0
    });
    
    return res;
  } catch (error) {
    logger.error('Logout endpoint error', { error });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}