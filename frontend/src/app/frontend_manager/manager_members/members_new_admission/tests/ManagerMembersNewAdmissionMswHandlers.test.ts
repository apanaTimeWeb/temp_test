import { createManagerMembersNewAdmissionHandlers } from '@/app/frontend_manager/manager_members/members_new_admission/mocks/manager_members_new_admission_handlers/ManagerMembersNewAdmissionHandlers';
import {
  formatAdmissionLocalIsoDate,
  nextAdmissionIdempotencyKey,
  resolveAdmissionErrorKey,
} from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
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

  it('serves enquiry prefill and enforces Idempotency-Key on photo and document uploads', async () => {
    const enqRes = await callEndpoint('/api/v1/manager/members/new-admission/enquiries/enq-123');
    expect(enqRes.status).toBe(200);
    expect((enqRes.body.data as { id: string }).id).toBe('enq-123');

    await expect(
      callEndpoint('/api/v1/manager/members/new-admission/mem-1/photo', { method: 'POST' }),
    ).rejects.toMatchObject({ statusCode: 400 });
    const photoRes = await callEndpoint('/api/v1/manager/members/new-admission/mem-1/photo', {
      method: 'POST',
      headers: { 'Idempotency-Key': '11111111-1111-4111-8111-111111111111' },
    });
    expect(photoRes.status).toBe(200);

    await expect(
      callEndpoint('/api/v1/manager/members/new-admission/mem-1/documents', { method: 'POST' }),
    ).rejects.toMatchObject({ statusCode: 400 });
    const docRes = await callEndpoint('/api/v1/manager/members/new-admission/mem-1/documents', {
      method: 'POST',
      headers: { 'Idempotency-Key': '22222222-2222-4222-8222-222222222222' },
    });
    expect(docRes.status).toBe(200);
  });

  it('formats local ISO dates, maps localized error keys, and reuses idempotency keys by payload fingerprint', () => {
    expect(formatAdmissionLocalIsoDate(new Date(2026, 0, 5, 0, 15, 0))).toBe('2026-01-05');
    expect(formatAdmissionLocalIsoDate(new Date(2026, 11, 21, 23, 55, 0))).toBe('2026-12-21');

    expect(resolveAdmissionErrorKey(401, undefined, 'LOAD_FAILED')).toBe('UNAUTHORIZED');
    expect(resolveAdmissionErrorKey(403, undefined, 'SUBMIT_FAILED')).toBe('FORBIDDEN');
    expect(resolveAdmissionErrorKey(403, 'QUOTA.LIMIT.EXCEEDED', 'SUBMIT_FAILED')).toBe('QUOTA_LIMIT_EXCEEDED');
    expect(resolveAdmissionErrorKey(403, 'QUOTA.SUBSCRIPTION.SUSPENDED', 'SUBMIT_FAILED')).toBe('SUBSCRIPTION_SUSPENDED');
    expect(resolveAdmissionErrorKey(403, 'QUOTA.SUBSCRIPTION.EXPIRED', 'SUBMIT_FAILED')).toBe('SUBSCRIPTION_EXPIRED');
    expect(resolveAdmissionErrorKey(404, undefined, 'LOAD_FAILED')).toBe('NOT_FOUND');
    expect(resolveAdmissionErrorKey(409, undefined, 'SUBMIT_FAILED')).toBe('CONFLICT');
    expect(resolveAdmissionErrorKey(429, undefined, 'SUBMIT_FAILED')).toBe('RATE_LIMITED');
    expect(resolveAdmissionErrorKey(503, 'DATABASE_UNAVAILABLE', 'LOAD_FAILED')).toBe('SERVER_ERROR');
    expect(resolveAdmissionErrorKey(400, 'BAD_REQUEST', 'SUBMIT_FAILED')).toBe('VALIDATION_FAILED');

    const ref: { current: { fp: string; key: string } | null } = { current: null };
    let seq = 0;
    const mint = () => `idem-${++seq}`;
    expect(nextAdmissionIdempotencyKey(ref, 'fp-a', mint)).toBe('idem-1');
    expect(nextAdmissionIdempotencyKey(ref, 'fp-a', mint)).toBe('idem-1');
    expect(nextAdmissionIdempotencyKey(ref, 'fp-b', mint)).toBe('idem-2');
  });
});
