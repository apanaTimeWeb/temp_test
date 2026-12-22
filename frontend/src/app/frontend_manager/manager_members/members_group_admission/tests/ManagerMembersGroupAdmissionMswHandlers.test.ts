import { createManagerMembersGroupAdmissionHandlers } from '@/app/frontend_manager/manager_members/members_group_admission/mocks/manager_members_group_admission_handlers/ManagerMembersGroupAdmissionHandlers';
import {
  formatGroupLocalIsoDate,
  resolveGroupErrorKey,
} from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionFormatAndStorage';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const ORIGIN = 'http://localhost:3000';
const BASE = `${ORIGIN}/api/v1/manager/members/group-admission`;

const server = setupServer(...createManagerMembersGroupAdmissionHandlers('populated'));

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

describe('ManagerMembersGroupAdmission MSW v2 Handlers (all 5 verified endpoints)', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves GET list, branch-context, options, and detail envelopes', async () => {
    const listRes = await callEndpoint('/api/v1/manager/members/group-admission');
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);

    const branchRes = await callEndpoint('/api/v1/manager/members/group-admission/branch-context');
    expect(branchRes.status).toBe(200);
    expect((branchRes.body.data as { branchId: string }).branchId).toBe('branch-main-001');

    const optsRes = await callEndpoint('/api/v1/manager/members/group-admission/options?branchId=branch-main-001');
    expect(optsRes.status).toBe(200);
    expect((optsRes.body.data as { plans: unknown[] }).plans).toHaveLength(1);

    const detailRes = await callEndpoint('/api/v1/manager/members/group-admission/11111111-1111-4111-8111-111111111111');
    expect(detailRes.status).toBe(200);
    expect((detailRes.body.data as { id: string }).id).toBe('11111111-1111-4111-8111-111111111111');
  });

  it('handles POST batch creation with mandatory Idempotency-Key and rejects missing key', async () => {
    const payload = JSON.stringify({
      branchId: 'branch-main-001',
      groupName: 'UPSC Morning Batch',
      coordinatorName: 'Student One',
      coordinatorPhone: '9000000001',
      planId: 'plan-1m',
      amountPaidMinor: 150000,
      paymentMode: 'CASH',
      members: [{ fullName: 'Student One', phone: '9000000001', shiftId: 'shift-m', seatId: 'seat-1' }],
    });

    await expect(
      callEndpoint('/api/v1/manager/members/group-admission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      }),
    ).rejects.toMatchObject({ statusCode: 400 });

    const receivedKeys: string[] = [];
    server.use(
      http.post(BASE, async ({ request }) => {
        const key = request.headers.get('Idempotency-Key') ?? '';
        receivedKeys.push(key);
        const parsed = (await request.clone().json()) as { groupName: string };
        return HttpResponse.json(
          { success: true, message: 'Created', data: { id: 'grp-new', groupName: parsed.groupName }, requestId: 'r-1' },
          { status: 201 },
        );
      }),
    );

    await callEndpoint('/api/v1/manager/members/group-admission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-key-retry-1' },
      body: payload,
    });
    await callEndpoint('/api/v1/manager/members/group-admission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-key-retry-1' },
      body: payload,
    });

    expect(Array.from(new Set(receivedKeys))).toEqual(['idem-key-retry-1']);
  });

  it('supports empty, serverError, unauthorized, and timeout scenarios', async () => {
    server.use(...createManagerMembersGroupAdmissionHandlers('empty'));
    const emptyRes = await callEndpoint('/api/v1/manager/members/group-admission');
    expect(emptyRes.body.data).toEqual([]);

    server.use(...createManagerMembersGroupAdmissionHandlers('serverError'));
    await expect(callEndpoint('/api/v1/manager/members/group-admission')).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerMembersGroupAdmissionHandlers('unauthorized'));
    await expect(callEndpoint('/api/v1/manager/members/group-admission/options')).rejects.toMatchObject({
      statusCode: 401,
    });

    server.use(...createManagerMembersGroupAdmissionHandlers('timeout'));
    await expect(callEndpoint('/api/v1/manager/members/group-admission/branch-context')).rejects.toMatchObject({
      statusCode: 504,
    });
  });

  it('formats local ISO dates and maps backend status/error codes to localized keys', () => {
    expect(formatGroupLocalIsoDate(new Date(2026, 11, 21, 0, 30))).toBe('2026-12-21');
    expect(resolveGroupErrorKey(401)).toBe('UNAUTHORIZED');
    expect(resolveGroupErrorKey(403, 'MANAGER.GROUP_ADMISSION.FORBIDDEN')).toBe('FORBIDDEN');
    expect(resolveGroupErrorKey(403, 'QUOTA.LIMIT.EXCEEDED')).toBe('QUOTA_LIMIT_EXCEEDED');
    expect(resolveGroupErrorKey(403, 'QUOTA.SUBSCRIPTION.SUSPENDED')).toBe('SUBSCRIPTION_SUSPENDED');
    expect(resolveGroupErrorKey(403, 'QUOTA.SUBSCRIPTION.EXPIRED')).toBe('SUBSCRIPTION_EXPIRED');
    expect(resolveGroupErrorKey(404, 'MANAGER.GROUP_ADMISSION.NOT_FOUND')).toBe('NOT_FOUND');
    expect(resolveGroupErrorKey(409, 'MANAGER.GROUP_ADMISSION.CONFLICT')).toBe('CONFLICT');
    expect(resolveGroupErrorKey(429)).toBe('RATE_LIMITED');
    expect(resolveGroupErrorKey(503, 'MANAGER.GROUP_ADMISSION.DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveGroupErrorKey(400, 'MANAGER.GROUP_ADMISSION.VALIDATION_FAILED')).toBe('CREATE_FAILED');
  });
});
