import { createManagerLockersManagementHandlers } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/mocks/manager_lockers_management_handlers/ManagerLockersManagementHandlers';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const ORIGIN = 'http://localhost:3000';
const BASE = `${ORIGIN}/api/v1/manager/lockers`;
const LOCKER_UUID = '55555555-5555-4555-8555-555555555555';

const server = setupServer(...createManagerLockersManagementHandlers('populated'));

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

describe('ManagerLockersManagement MSW v2 Handlers (all 6 verified endpoints)', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves GET lockers and member-options envelopes', async () => {
    const lockersRes = await callEndpoint('/api/v1/manager/lockers');
    expect(lockersRes.status).toBe(200);
    expect(Array.isArray(lockersRes.body.data)).toBe(true);

    const membersRes = await callEndpoint('/api/v1/manager/lockers/member-options');
    expect(membersRes.status).toBe(200);
    expect((membersRes.body.data as unknown[])).toHaveLength(1);
  });

  it('enforces Idempotency-Key on POST create, POST allot, PATCH release, and PATCH report-lost-key', async () => {
    await expect(
      callEndpoint('/api/v1/manager/lockers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lockerCode: 'L-99' }),
      }),
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      callEndpoint(`/api/v1/manager/lockers/${LOCKER_UUID}/allot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId: LOCKER_UUID }),
      }),
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      callEndpoint(`/api/v1/manager/lockers/${LOCKER_UUID}/release`, { method: 'PATCH' }),
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      callEndpoint(`/api/v1/manager/lockers/${LOCKER_UUID}/report-lost-key`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fineMinor: 50000 }),
      }),
    ).rejects.toMatchObject({ statusCode: 400 });

    const receivedKeys: string[] = [];
    server.use(
      http.post(BASE, async ({ request }) => {
        receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        const parsed = (await request.clone().json()) as { lockerCode: string };
        return HttpResponse.json(
          { success: true, message: 'Created', data: { id: parsed.lockerCode, status: 'FREE' }, requestId: 'r-1' },
          { status: 201 },
        );
      }),
    );

    await callEndpoint('/api/v1/manager/lockers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-locker-retry-1' },
      body: JSON.stringify({ lockerCode: 'L-99' }),
    });
    await callEndpoint('/api/v1/manager/lockers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-locker-retry-1' },
      body: JSON.stringify({ lockerCode: 'L-99' }),
    });
    expect(Array.from(new Set(receivedKeys))).toEqual(['idem-locker-retry-1']);

    const allotRes = await callEndpoint(`/api/v1/manager/lockers/${LOCKER_UUID}/allot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-allot-1' },
      body: JSON.stringify({ memberId: LOCKER_UUID }),
    });
    expect(allotRes.status).toBe(200);

    const releaseRes = await callEndpoint(`/api/v1/manager/lockers/${LOCKER_UUID}/release`, {
      method: 'PATCH',
      headers: { 'Idempotency-Key': 'idem-release-1' },
    });
    expect(releaseRes.status).toBe(200);

    const lostRes = await callEndpoint(`/api/v1/manager/lockers/${LOCKER_UUID}/report-lost-key`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-lost-1' },
      body: JSON.stringify({ fineMinor: 50000 }),
    });
    expect(lostRes.status).toBe(200);
  });

  it('supports empty, serverError, unauthorized, and timeout scenarios', async () => {
    server.use(...createManagerLockersManagementHandlers('empty'));
    const emptyRes = await callEndpoint('/api/v1/manager/lockers');
    expect(emptyRes.body.data).toEqual([]);

    server.use(...createManagerLockersManagementHandlers('serverError'));
    await expect(callEndpoint('/api/v1/manager/lockers')).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerLockersManagementHandlers('unauthorized'));
    await expect(callEndpoint('/api/v1/manager/lockers/member-options')).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerLockersManagementHandlers('timeout'));
    await expect(callEndpoint('/api/v1/manager/lockers')).rejects.toMatchObject({ statusCode: 504 });
  });
});
