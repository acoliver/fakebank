import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Routes that don't require authentication
const publicRoutes = [
  '/',
  '/auth/login',
  '/api/auth/login',
  '/api/health',
];

// Routes and their required roles
const routePermissions: Record<string, string[]> = {
  '/audit': ['SUPERVISOR', 'INFORMATION'],
  '/api/audit': ['SUPERVISOR', 'INFORMATION'],
  '/applications': ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR'],
  '/api/applications': ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR'],
  '/customers': ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR'],
  '/api/customers': ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR'],
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes
  if (publicRoutes.some(route => pathname === route || pathname.startsWith(`${route}/`))) {
    return NextResponse.next();
  }

  // Allow static assets and Next.js internals
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.includes('.') // files with extensions
  ) {
    return NextResponse.next();
  }

  // For protected routes, we'll rely on client-side auth checks
  // since we can't easily access Zustand state from middleware
  // The actual protection happens in the layout components
  return NextResponse.next();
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