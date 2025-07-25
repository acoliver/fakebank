import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { logger } from '@utils/logger';

// Routes that don't require authentication
const publicRoutes = [
  '/auth/login',
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/health',
  '/_next',
  '/favicon.ico'
];

// Routes that require specific roles
const roleBasedRoutes = {
  '/audit': ['SUPERVISOR', 'INFORMATION'],
  '/api/audit': ['SUPERVISOR', 'INFORMATION'],
  '/applications/approve': ['SUPERVISOR', 'BRANCH_MANAGER'],
  '/users': ['SUPERVISOR']
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Log all requests
  logger.debug('Request', {
    method: request.method,
    path: pathname,
    ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip')
  });
  
  // Check if route is public
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));
  if (isPublicRoute) {
    return NextResponse.next();
  }
  
  // Check for authentication token
  const authToken = request.cookies.get('auth-token')?.value || 
                   request.headers.get('authorization')?.replace('Bearer ', '');
  
  if (!authToken && !pathname.startsWith('/auth')) {
    // Redirect to login for web pages
    if (!pathname.startsWith('/api')) {
      const url = new URL('/auth/login', request.url);
      url.searchParams.set('redirect', pathname);
      return NextResponse.redirect(url);
    }
    
    // Return 401 for API routes
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }
  
  // Add security headers
  const response = NextResponse.next();
  
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:;"
  );
  
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};