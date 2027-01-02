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

function parseTokenClaims(token: string): { expiredOrMalformed: boolean; role: string | null } {
  const segments = token.split('.');
  if (segments.length !== 3) return { expiredOrMalformed: true, role: null };
  const payloadSegment = segments[1];
  if (!payloadSegment) return { expiredOrMalformed: true, role: null };
  try {
    const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
    const decoded = JSON.parse(atob(padded)) as { exp?: unknown; role?: unknown };
    if (typeof decoded.exp !== 'number' || !Number.isFinite(decoded.exp)) {
      return { expiredOrMalformed: true, role: null };
    }
    const role = typeof decoded.role === 'string' ? decoded.role.trim().toUpperCase() : null;
    return { expiredOrMalformed: decoded.exp * 1000 <= Date.now(), role };
  } catch {
    return { expiredOrMalformed: true, role: null };
  }
}

function resolveCrossPortalRedirect(pathname: string, role: string | null): string | null {
  if (!role) return null;
  const isSuperadminPath = pathname === '/superadmin' || pathname.startsWith('/superadmin/') || pathname === '/frontend_superadmin' || pathname.startsWith('/frontend_superadmin/');
  const isAdminPath = pathname === '/admin' || pathname.startsWith('/admin/') || pathname === '/frontend_admin' || pathname.startsWith('/frontend_admin/');
  const isManagerPath = pathname === '/manager' || pathname.startsWith('/manager/') || pathname === '/frontend_manager' || pathname.startsWith('/frontend_manager/');
  const isSuperadminRole = role === 'SUPERADMIN' || role === 'PLATFORM_ADMIN' || role === 'PLATFORM_SUPERADMIN';
  const isAdminRole = role === 'ADMIN' || role === 'LIBRARY_ADMIN';
  const isManagerRole = role === 'MANAGER' || role === 'BRANCH_MANAGER' || role === 'STAFF';
  if (isSuperadminPath && !isSuperadminRole) {
    return isManagerRole ? '/manager' : '/admin';
  }
  if (isAdminPath && !isAdminRole) {
    return isSuperadminRole ? '/superadmin' : '/manager';
  }
  if (isManagerPath && !isManagerRole) {
    return isSuperadminRole ? '/superadmin' : '/admin';
  }
  return null;
}

function buildSafeRedirect(request: NextRequest, locationPath: string): NextResponse {
  const safePath = locationPath.startsWith('/') && !locationPath.startsWith('//') ? locationPath : '/auth/login';
  // Prefer explicit server-configured public origin when set (never trust X-Forwarded-Host -> open-redirect safe).
  const configuredOrigin = (process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || '').trim();
  if (configuredOrigin) {
    try {
      const parsed = new URL(configuredOrigin);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        const res = NextResponse.redirect(new URL(safePath, parsed.origin), 307);
        res.headers.set('Cache-Control', 'no-store');
        return res;
      }
    } catch {
      // Ignore malformed env value and fall through to request origin.
    }
  }
  const hostHeader = (request.headers.get('host') || '').trim();
  const baseOrigin = /^[a-z0-9.-]+(:\d{1,5})?$/i.test(hostHeader)
    ? `${request.nextUrl.protocol}//${hostHeader}`
    : request.nextUrl.origin;
  const target = new URL(safePath, baseOrigin);
  const protoHeader = (request.headers.get('x-forwarded-proto') || '').split(',')[0]?.trim().toLowerCase();
  const isLocalHost = target.hostname === 'localhost' || target.hostname === '127.0.0.1';
  if (!isLocalHost && (protoHeader === 'https' || protoHeader === 'http')) {
    target.protocol = `${protoHeader}:`;
    // Strip internal Node listen port (:3000) when terminating TLS / proxying behind Nginx or Cloudflare.
    if (target.port === '3000' && protoHeader === 'https') {
      target.port = '';
    }
  }
  const res = NextResponse.redirect(target, 307);
  res.headers.set('Cache-Control', 'no-store');
  return res;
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
  const { expiredOrMalformed, role } = refreshCookie ? parseTokenClaims(refreshCookie) : { expiredOrMalformed: true, role: null };
  if (!refreshCookie || expiredOrMalformed) {
    return buildSafeRedirect(request, '/auth/login');
  }

  const roleRedirect = resolveCrossPortalRedirect(pathname, role);
  if (roleRedirect) {
    return buildSafeRedirect(request, roleRedirect);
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
