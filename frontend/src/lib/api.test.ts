import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api';
import { persistAuthSession } from '@/lib/auth';

function makeJwt(expOffsetSeconds: number, role = 'MANAGER'): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + expOffsetSeconds;
  const payload = btoa(JSON.stringify({ sub: 'user-1', role, exp }));
  return `${header}.${payload}.sig`;
}

describe('Host apiFetch role scoping and silent auto-refresh', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('proactively refreshes expiring tokens and routes role tokens strictly per API prefix', async () => {
    const expiringMgr = makeJwt(20, 'MANAGER');
    const freshMgr = makeJwt(900, 'MANAGER');
    const validSa = makeJwt(900, 'SUPERADMIN');

    persistAuthSession({ accessToken: expiringMgr, refreshToken: 'mgr-ref-1', role: 'manager' });
    persistAuthSession({ accessToken: validSa, refreshToken: 'sa-ref-1', role: 'superadmin' });

    const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/auth/refresh')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: { accessToken: freshMgr, refreshToken: 'mgr-ref-2', role: 'manager' },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ success: true, data: { items: [] } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/api/v1/manager/members/directory');
    await apiFetch('/api/v1/superadmin/libraries/directory');

    expect(fetchMock).toHaveBeenCalledTimes(3);
    const mgrHeaders = new Headers(fetchMock.mock.calls[1]?.[1]?.headers);
    const saHeaders = new Headers(fetchMock.mock.calls[2]?.[1]?.headers);
    expect(mgrHeaders.get('Authorization')).toBe(`Bearer ${freshMgr}`);
    expect(saHeaders.get('Authorization')).toBe(`Bearer ${validSa}`);
  });

  it('retries once after silent refresh when a request receives 401', async () => {
    const validLooking = makeJwt(600, 'SUPERADMIN');
    const freshSa = makeJwt(900, 'SUPERADMIN');
    persistAuthSession({ accessToken: validLooking, refreshToken: 'sa-ref-1', role: 'superadmin' });

    let apiCallCount = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/auth/refresh')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: { accessToken: freshSa, refreshToken: 'sa-ref-2', role: 'superadmin' },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      apiCallCount += 1;
      if (apiCallCount === 1) {
        return new Response(JSON.stringify({ success: false, message: 'Expired', data: null, errorCode: 'AUTH.TOKEN.EXPIRED', statusCode: 401, requestId: 'r1' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ success: true, data: { ok: true } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await apiFetch<{ success: boolean; data: { ok: boolean } }>('/api/v1/superadmin/dashboard/overview');
    expect(res).toEqual({ success: true, data: { ok: true } });
    expect(apiCallCount).toBe(2);
    expect(window.localStorage.getItem('auth_token_superadmin')).toBe(freshSa);
  });

  it('sends credentials include, Accept-Language, and X-CSRF-Token on mutating requests', async () => {
    document.cookie = 'csrf_token=csrf-test-123';
    document.documentElement.lang = 'hi';
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ success: true, data: { ok: true } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }));
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/api/v1/manager/settings/security', {
      method: 'PATCH',
      body: JSON.stringify({ mfaRequired: true }),
    });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    const headers = new Headers(init?.headers);
    expect(init?.credentials).toBe('include');
    expect(headers.get('Accept-Language')).toBe('hi');
    expect(headers.get('X-CSRF-Token')).toBe('csrf-test-123');
    expect(headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/i);
    document.cookie = 'csrf_token=; max-age=0';
    document.documentElement.lang = 'en';
  });

  it('attaches credentials include, Accept-Language, and X-CSRF-Token on /api/auth/ mutations without clobbering Response', async () => {
    document.cookie = 'csrf_token=csrf-auth-456';
    document.documentElement.lang = 'hi';
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      success: true,
      message: 'Accepted',
      data: { role: 'admin' },
      status: 'should-not-overwrite-response-status',
    }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '550e8400-e29b-41d4-a716-446655440000' },
      body: JSON.stringify({ email: 'a@example.invalid', password: 'SyntheticPassword1' }),
    });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    const headers = new Headers(init?.headers);
    expect(init?.credentials).toBe('include');
    expect(headers.get('Accept-Language')).toBe('hi');
    expect(headers.get('X-CSRF-Token')).toBe('csrf-auth-456');
    expect(headers.get('Idempotency-Key')).toBe('550e8400-e29b-41d4-a716-446655440000');
    expect(res.status).toBe(200);
    expect((res as unknown as { success?: boolean }).success).toBe(true);
    document.cookie = 'csrf_token=; max-age=0';
    document.documentElement.lang = 'en';
  });
});
