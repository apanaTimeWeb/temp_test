import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED_PREFIXES = [
  '/superadmin',
  '/frontend_superadmin',
  '/admin',
  '/frontend_admin',
  '/manager',
  '/frontend_manager',
] as const;

const REFRESH_COOKIE_NAME = 'libos_rt';

function isTokenExpiredOrMalformed(token: string): boolean {
  const segments = token.split('.');
  if (segments.length !== 3) return true;
  const payloadSegment = segments[1];
  if (!payloadSegment) return true;
  try {
    const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
    const decoded = JSON.parse(atob(padded)) as { exp?: unknown };
    if (typeof decoded.exp !== 'number' || !Number.isFinite(decoded.exp)) return true;
    return decoded.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const refreshCookie = request.cookies.get(REFRESH_COOKIE_NAME)?.value?.trim() ?? '';
  if (!refreshCookie || isTokenExpiredOrMalformed(refreshCookie)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/auth/login';
    loginUrl.search = '';
    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const hostHeader = forwardedHost || request.headers.get('host')?.trim();
    if (hostHeader) {
      loginUrl.host = hostHeader;
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/superadmin/:path*',
    '/frontend_superadmin/:path*',
    '/admin/:path*',
    '/frontend_admin/:path*',
    '/manager/:path*',
    '/frontend_manager/:path*',
  ],
};
