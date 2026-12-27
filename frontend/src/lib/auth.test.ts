import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAuthState,
  getAuthToken,
  getCurrentUser,
  getRefreshToken,
  inferAuthRoleFromPathOrUrl,
  isJwtExpiringSoon,
  persistAuthSession,
  refreshAuthSession,
} from '@/lib/auth';

function makeJwt(expOffsetSeconds: number, role = 'ADMIN'): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + expOffsetSeconds;
  const payload = btoa(JSON.stringify({ sub: 'user-1', role, exp }));
  return `${header}.${payload}.sig`;
}

describe('Role-scoped auth storage & single-flight refresh', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('isolates superadmin, admin, and manager sessions concurrently without overwrites or cross-logout', () => {
    const saJwt = makeJwt(900, 'SUPERADMIN');
    const admJwt = makeJwt(900, 'ADMIN');
    const mgrJwt = makeJwt(900, 'MANAGER');

    persistAuthSession({ accessToken: saJwt, refreshToken: 'sa-ref', role: 'superadmin', email: 'sa@lib.org', mustChangePassword: false });
    persistAuthSession({ accessToken: admJwt, refreshToken: 'adm-ref', role: 'admin', email: 'adm@lib.org', mustChangePassword: true });
    persistAuthSession({ accessToken: mgrJwt, refreshToken: 'mgr-ref', role: 'manager', email: 'mgr@lib.org', mustChangePassword: false, timezone: 'Asia/Kolkata' });

    expect(getAuthToken('superadmin')).toBe(saJwt);
    expect(getRefreshToken('superadmin')).toBe('sa-ref');
    expect(getCurrentUser('superadmin')?.email).toBe('sa@lib.org');

    expect(getAuthToken('admin')).toBe(admJwt);
    expect(getRefreshToken('admin')).toBe('adm-ref');
    expect(getCurrentUser('admin')?.email).toBe('adm@lib.org');

    expect(getAuthToken('manager')).toBe(mgrJwt);
    expect(getRefreshToken('manager')).toBe('mgr-ref');
    expect(getCurrentUser('manager')?.email).toBe('mgr@lib.org');
    expect(getCurrentUser('manager')?.timezone).toBe('Asia/Kolkata');

    // Logging out manager leaves superadmin and admin completely intact
    clearAuthState('manager');
    expect(getAuthToken('manager')).toBeNull();
    expect(getRefreshToken('manager')).toBeNull();
    expect(getCurrentUser('manager')).toBeNull();
    expect(getAuthToken('superadmin')).toBe(saJwt);
    expect(getAuthToken('admin')).toBe(admJwt);
  });

  it('infers portal roles accurately from API URLs and frontend routes', () => {
    expect(inferAuthRoleFromPathOrUrl('/api/v1/superadmin/libraries/directory')).toBe('superadmin');
    expect(inferAuthRoleFromPathOrUrl('/api/v1/admin/members/directory')).toBe('admin');
    expect(inferAuthRoleFromPathOrUrl('/api/v1/manager/members/new-admission')).toBe('manager');
    expect(inferAuthRoleFromPathOrUrl('/admin/admin_dashboard')).toBe('admin');
    expect(inferAuthRoleFromPathOrUrl('/manager/manager_dashboard')).toBe('manager');
  });

  it('deduplicates concurrent refresh calls into a single /api/auth/refresh request and rotates tokens', async () => {
    const expiredJwt = makeJwt(-10, 'MANAGER');
    const freshJwt = makeJwt(900, 'MANAGER');
    persistAuthSession({ accessToken: expiredJwt, refreshToken: 'mgr-ref-1', role: 'manager', email: 'mgr@lib.org' });
    expect(isJwtExpiringSoon(expiredJwt, 60)).toBe(true);
    expect(isJwtExpiringSoon(freshJwt, 60)).toBe(false);

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          message: 'AUTH.SESSION_REFRESHED',
          data: { accessToken: freshJwt, refreshToken: 'mgr-ref-2', role: 'manager', email: 'mgr@lib.org' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const [t1, t2, t3] = await Promise.all([
      refreshAuthSession('manager', true),
      refreshAuthSession('manager', true),
      refreshAuthSession('manager', true),
    ]);

    expect(t1).toBe(freshJwt);
    expect(t2).toBe(freshJwt);
    expect(t3).toBe(freshJwt);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getAuthToken('manager')).toBe(freshJwt);
    expect(getRefreshToken('manager')).toBe('mgr-ref-2');
  });

  it('clears only the failing role session when refresh returns 401', async () => {
    const saJwt = makeJwt(900, 'SUPERADMIN');
    const admJwt = makeJwt(-30, 'ADMIN');
    persistAuthSession({ accessToken: saJwt, refreshToken: 'sa-ref', role: 'superadmin' });
    persistAuthSession({ accessToken: admJwt, refreshToken: 'adm-ref-revoked', role: 'admin' });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: false, message: 'Revoked', data: null }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const refreshed = await refreshAuthSession('admin', true);
    expect(refreshed).toBeNull();
    expect(getAuthToken('admin')).toBeNull();
    expect(getRefreshToken('admin')).toBeNull();
    expect(getAuthToken('superadmin')).toBe(saJwt);
  });
});
