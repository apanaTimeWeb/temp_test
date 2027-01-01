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
    const loginUrl = new URL('/auth/login', request.nextUrl.origin);
    return NextResponse.redirect(loginUrl);
  }

  const roleRedirect = resolveCrossPortalRedirect(pathname, role);
  if (roleRedirect) {
    const portalUrl = new URL(roleRedirect, request.nextUrl.origin);
    return NextResponse.redirect(portalUrl);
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
