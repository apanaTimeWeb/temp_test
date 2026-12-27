import { createManagerNavigationNavigationHandlers } from '@/app/frontend_manager/manager_navigation/navigation/mocks/manager_navigation_navigation_handlers/ManagerNavigationNavigationHandlers';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const ORIGIN = 'http://localhost:3000';
const NOTIF_UUID = '44444444-4444-4444-8444-444444444444';

const server = setupServer(...createManagerNavigationNavigationHandlers('populated'));

async function callEndpoint(path: string, init?: RequestInit) {
  const res = await fetch(`${ORIGIN}${path}`, init);
  const body = (await res.json()) as {
    success: boolean;
    data: unknown;
    errorCode?: string;
    statusCode?: number;
    requestId: string;
  };
  if (!body.success) {
    throw Object.assign(new Error(body.errorCode || 'REQUEST_FAILED'), { statusCode: res.status });
  }
  return { status: res.status, body };
}

describe('ManagerNavigationNavigation MSW v2 Handlers (all 5 verified endpoints)', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves GET notifications, profile, and entitlements envelopes', async () => {
    const listRes = await callEndpoint('/api/v1/manager/navigation/notifications');
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);

    const profileRes = await callEndpoint('/api/v1/manager/navigation/profile');
    expect(profileRes.status).toBe(200);
    expect((profileRes.body.data as { branchLabel: string }).branchLabel).toBe('Central Library');

    const entRes = await callEndpoint('/api/v1/manager/navigation/entitlements');
    expect(entRes.status).toBe(200);
    expect((entRes.body.data as { portal: string }).portal).toBe('MANAGER');
  });

  it('enforces Idempotency-Key on PATCH read and POST clear-all mutations', async () => {
    await expect(
      callEndpoint(`/api/v1/manager/navigation/notifications/${NOTIF_UUID}/read`, { method: 'PATCH' }),
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      callEndpoint('/api/v1/manager/navigation/notifications/clear-all', { method: 'POST' }),
    ).rejects.toMatchObject({ statusCode: 400 });

    const receivedKeys: string[] = [];
    server.use(
      http.post(`${ORIGIN}/api/v1/manager/navigation/notifications/clear-all`, async ({ request }) => {
        receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        await request.clone().json();
        return HttpResponse.json({ success: true, message: 'OK', data: { cleared: true, updatedCount: 1 }, requestId: 'r-1' });
      }),
    );

    await callEndpoint('/api/v1/manager/navigation/notifications/clear-all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-nav-retry-1' },
      body: JSON.stringify({}),
    });
    await callEndpoint('/api/v1/manager/navigation/notifications/clear-all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-nav-retry-1' },
      body: JSON.stringify({}),
    });
    expect(Array.from(new Set(receivedKeys))).toEqual(['idem-nav-retry-1']);

    const readRes = await callEndpoint(`/api/v1/manager/navigation/notifications/${NOTIF_UUID}/read`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-nav-read-1' },
      body: JSON.stringify({}),
    });
    expect(readRes.status).toBe(200);
  });

  it('supports empty, serverError, unauthorized, and timeout scenarios', async () => {
    server.use(...createManagerNavigationNavigationHandlers('empty'));
    const emptyRes = await callEndpoint('/api/v1/manager/navigation/notifications');
    expect(emptyRes.body.data).toEqual([]);

    server.use(...createManagerNavigationNavigationHandlers('serverError'));
    await expect(callEndpoint('/api/v1/manager/navigation/notifications')).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerNavigationNavigationHandlers('unauthorized'));
    await expect(callEndpoint('/api/v1/manager/navigation/profile')).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerNavigationNavigationHandlers('timeout'));
    await expect(callEndpoint('/api/v1/manager/navigation/notifications')).rejects.toMatchObject({ statusCode: 504 });
  });
});
