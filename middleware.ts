import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/auth';

const publicPaths = [
  '/login',
  '/manifest.json',
  '/favicon.ico',
  '/api/health',
  '/api/release',
  '/api/auth/',
  '/api/search',
  '/api/stations/search',
  '/api/trains/search',
  '/api/trains/',
  '/api/train/',
  '/api/telemetry/',
  '/api/weather',
  '/api/terrain',
  '/api/community',
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    publicPaths.some((path) => pathname === path || pathname.startsWith(path)) ||
    pathname.startsWith('/_next')
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get('railpulse_session')?.value;
  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const payload = await verifySessionToken(token);
  if (!payload) {
    if (pathname.startsWith('/api/')) {
      const response = NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 });
      response.cookies.delete('railpulse_session');
      return response;
    }
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete('railpulse_session');
    return response;
  }

  if (pathname.startsWith('/admin') && payload.role !== 'admin' && payload.role !== 'staff') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  const headers = new Headers(request.headers);
  headers.set('x-user-name', payload.username);
  headers.set('x-user-role', payload.role);

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|manifest.json).*)'],
};
