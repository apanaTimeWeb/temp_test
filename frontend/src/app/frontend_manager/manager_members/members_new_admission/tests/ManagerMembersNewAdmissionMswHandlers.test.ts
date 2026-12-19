import { createManagerMembersNewAdmissionHandlers } from '@/app/frontend_manager/manager_members/members_new_admission/mocks/manager_members_new_admission_handlers/ManagerMembersNewAdmissionHandlers';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const ORIGIN = 'http://localhost:3000';
const CREATE_URL = `${ORIGIN}/api/v1/manager/members/new-admission`;

const server = setupServer(...createManagerMembersNewAdmissionHandlers('populated'));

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

describe('ManagerMembersNewAdmission MSW v2 Handlers (all 4 verified endpoints)', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves GET branch-context, options, and coupons/validate envelopes', async () => {
    const branchRes = await callEndpoint('/api/v1/manager/members/new-admission/branch-context');
    expect(branchRes.status).toBe(200);
    expect((branchRes.body.data as { branchId: string }).branchId).toBe('branch-main-001');

    const optsRes = await callEndpoint('/api/v1/manager/members/new-admission/options?branchId=branch-main-001');
    expect(optsRes.status).toBe(200);
    expect((optsRes.body.data as { plans: unknown[] }).plans).toHaveLength(1);

    const couponRes = await callEndpoint(
      '/api/v1/manager/members/new-admission/coupons/validate?branchId=branch-main-001&code=SAVE100&amountMinor=150000',
    );
    expect(couponRes.status).toBe(200);
    expect((couponRes.body.data as { code: string; discountMinor: number }).code).toBe('SAVE100');
  });

  it('enforces mandatory Idempotency-Key on POST new admission and preserves retry uniqueness', async () => {
    const payload = JSON.stringify({
      branchId: 'branch-main-001',
      fullName: 'Student One',
      phone: '9000000001',
      shiftId: 'shift-morning',
      seatId: 'seat-a1',
      planId: 'plan-1m',
      amountPaidMinor: 150000,
      paymentMode: 'CASH',
    });

    await expect(
      callEndpoint('/api/v1/manager/members/new-admission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      }),
    ).rejects.toMatchObject({ statusCode: 400 });

    const receivedKeys: string[] = [];
    server.use(
      http.post(CREATE_URL, async ({ request }) => {
        receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        const parsed = (await request.clone().json()) as { fullName: string };
        return HttpResponse.json(
          { success: true, message: 'Created', data: { id: 'mem-1', fullName: parsed.fullName }, requestId: 'r-1' },
          { status: 201 },
        );
      }),
    );

    await callEndpoint('/api/v1/manager/members/new-admission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-admit-retry-1' },
      body: payload,
    });
    await callEndpoint('/api/v1/manager/members/new-admission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-admit-retry-1' },
      body: payload,
    });
    expect(Array.from(new Set(receivedKeys))).toEqual(['idem-admit-retry-1']);
  });

  it('supports empty, serverError, unauthorized, and timeout scenarios', async () => {
    server.use(...createManagerMembersNewAdmissionHandlers('empty'));
    const emptyRes = await callEndpoint('/api/v1/manager/members/new-admission/options?branchId=branch-main-001');
    expect((emptyRes.body.data as { plans: unknown[] }).plans).toEqual([]);

    server.use(...createManagerMembersNewAdmissionHandlers('serverError'));
    await expect(callEndpoint('/api/v1/manager/members/new-admission/branch-context')).rejects.toMatchObject({
      statusCode: 500,
    });

    server.use(...createManagerMembersNewAdmissionHandlers('unauthorized'));
    await expect(
      callEndpoint('/api/v1/manager/members/new-admission/coupons/validate?branchId=b1&code=X&amountMinor=100'),
    ).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerMembersNewAdmissionHandlers('timeout'));
    await expect(callEndpoint('/api/v1/manager/members/new-admission/options')).rejects.toMatchObject({
      statusCode: 504,
    });
  });
});
