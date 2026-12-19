import { createManagerMembersReferralBonusHandlers } from '@/app/frontend_manager/manager_members/members_referral_bonus/mocks/manager_members_referral_bonus_handlers/ManagerMembersReferralBonusHandlers';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const ORIGIN = 'http://localhost:3000';
const BASE = `${ORIGIN}/api/v1/manager/members/referral-bonus`;
const REF_UUID = '33333333-3333-4333-8333-333333333333';

const server = setupServer(...createManagerMembersReferralBonusHandlers('populated'));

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

describe('ManagerMembersReferralBonus MSW v2 Handlers (all 6 verified endpoints)', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves GET list, member-options, and export-csv envelopes', async () => {
    const listRes = await callEndpoint('/api/v1/manager/members/referral-bonus');
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);

    const membersRes = await callEndpoint('/api/v1/manager/members/referral-bonus/member-options');
    expect(membersRes.status).toBe(200);
    expect((membersRes.body.data as unknown[])).toHaveLength(1);

    const csvRes = await callEndpoint('/api/v1/manager/members/referral-bonus/export-csv');
    expect(csvRes.status).toBe(200);
    expect((csvRes.body.data as { filename: string }).filename).toContain('.csv');
  });

  it('enforces Idempotency-Key on POST create, PATCH approve, and DELETE mutations', async () => {
    const createBody = JSON.stringify({ referrerMemberId: REF_UUID, referredMemberName: 'Rohan', bonusMinor: 50000 });

    await expect(
      callEndpoint('/api/v1/manager/members/referral-bonus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: createBody,
      }),
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      callEndpoint(`/api/v1/manager/members/referral-bonus/${REF_UUID}/approve`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'FEE_ADJUSTMENT' }),
      }),
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      callEndpoint(`/api/v1/manager/members/referral-bonus/${REF_UUID}`, { method: 'DELETE' }),
    ).rejects.toMatchObject({ statusCode: 400 });

    const receivedKeys: string[] = [];
    server.use(
      http.post(BASE, async ({ request }) => {
        receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        const parsed = (await request.clone().json()) as { referredMemberName: string };
        return HttpResponse.json(
          { success: true, message: 'Created', data: { id: 'ref-new', referredMemberName: parsed.referredMemberName }, requestId: 'r-1' },
          { status: 201 },
        );
      }),
    );

    await callEndpoint('/api/v1/manager/members/referral-bonus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-ref-retry-1' },
      body: createBody,
    });
    await callEndpoint('/api/v1/manager/members/referral-bonus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-ref-retry-1' },
      body: createBody,
    });
    expect(Array.from(new Set(receivedKeys))).toEqual(['idem-ref-retry-1']);

    const appRes = await callEndpoint(`/api/v1/manager/members/referral-bonus/${REF_UUID}/approve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-approve-1' },
      body: JSON.stringify({ method: 'FEE_ADJUSTMENT' }),
    });
    expect(appRes.status).toBe(200);

    const delRes = await callEndpoint(`/api/v1/manager/members/referral-bonus/${REF_UUID}`, {
      method: 'DELETE',
      headers: { 'Idempotency-Key': 'idem-delete-1' },
    });
    expect((delRes.body.data as { deleted: boolean }).deleted).toBe(true);
  });

  it('supports empty, serverError, unauthorized, and timeout scenarios', async () => {
    server.use(...createManagerMembersReferralBonusHandlers('empty'));
    const emptyRes = await callEndpoint('/api/v1/manager/members/referral-bonus');
    expect(emptyRes.body.data).toEqual([]);

    server.use(...createManagerMembersReferralBonusHandlers('serverError'));
    await expect(callEndpoint('/api/v1/manager/members/referral-bonus')).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerMembersReferralBonusHandlers('unauthorized'));
    await expect(callEndpoint('/api/v1/manager/members/referral-bonus/member-options')).rejects.toMatchObject({
      statusCode: 401,
    });

    server.use(...createManagerMembersReferralBonusHandlers('timeout'));
    await expect(callEndpoint('/api/v1/manager/members/referral-bonus/export-csv')).rejects.toMatchObject({
      statusCode: 504,
    });
  });
});
