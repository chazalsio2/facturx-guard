import { NextRequest, NextResponse } from 'next/server';

const SESSION_COOKIE_NAME = 'facturx_session';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  // Protected routes: /dashboard, /dashboard/*
  if (pathname.startsWith('/dashboard')) {
    if (!sessionCookie || !sessionCookie.includes('.')) {
      // Immediate server-side redirect to /auth/login - no HTML / unauthenticated content ever served
      const loginUrl = new URL('/auth/login', req.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Quick structural check: must have 2 base64url segments
    const parts = sessionCookie.split('.');
    if (parts.length !== 2) {
      const loginUrl = new URL('/auth/login', req.url);
      const res = NextResponse.redirect(loginUrl);
      res.cookies.delete(SESSION_COOKIE_NAME);
      return res;
    }

    try {
      // Decode payload to verify expiration
      const segment = parts[0] || '';
      const payloadJson = atob(segment.replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(payloadJson);
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp < now) {
        const loginUrl = new URL('/auth/login', req.url);
        const res = NextResponse.redirect(loginUrl);
        res.cookies.delete(SESSION_COOKIE_NAME);
        return res;
      }
    } catch (e) {
      const loginUrl = new URL('/auth/login', req.url);
      const res = NextResponse.redirect(loginUrl);
      res.cookies.delete(SESSION_COOKIE_NAME);
      return res;
    }

    return NextResponse.next();
  }

  // Auth routes: /auth/login, /auth/register
  // If user is already authenticated with a valid session, redirect to /dashboard
  if (pathname === '/auth/login' || pathname === '/auth/register') {
    if (sessionCookie && sessionCookie.includes('.')) {
      try {
        const parts = sessionCookie.split('.');
        if (parts.length === 2 && parts[0]) {
          const payloadJson = atob(parts[0].replace(/-/g, '+').replace(/_/g, '/'));
          const payload = JSON.parse(payloadJson);
          const now = Math.floor(Date.now() / 1000);
          if (payload.exp && payload.exp >= now) {
            return NextResponse.redirect(new URL('/dashboard', req.url));
          }
        }
      } catch (e) {
        // Continue to login
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/auth/login', '/auth/register'],
};
