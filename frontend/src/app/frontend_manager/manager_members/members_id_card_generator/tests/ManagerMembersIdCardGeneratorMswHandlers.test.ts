import { createManagerMembersIdCardGeneratorHandlers } from '@/app/frontend_manager/manager_members/members_id_card_generator/mocks/manager_members_id_card_generator_handlers/ManagerMembersIdCardGeneratorHandlers';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const ORIGIN = 'http://localhost:3000';
const BASE = `${ORIGIN}/api/v1/manager/members/id-cards`;
const CARD_UUID = '22222222-2222-4222-8222-222222222222';

const server = setupServer(...createManagerMembersIdCardGeneratorHandlers('populated'));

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

describe('ManagerMembersIdCardGenerator MSW v2 Handlers (all 5 verified endpoints)', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves GET issued list, candidates, and detail envelopes', async () => {
    const issuedRes = await callEndpoint('/api/v1/manager/members/id-cards');
    expect(issuedRes.status).toBe(200);
    expect(Array.isArray(issuedRes.body.data)).toBe(true);

    const candidatesRes = await callEndpoint('/api/v1/manager/members/id-cards/candidates');
    expect(candidatesRes.status).toBe(200);
    expect((candidatesRes.body.data as unknown[])).toHaveLength(1);

    const detailRes = await callEndpoint(`/api/v1/manager/members/id-cards/${CARD_UUID}`);
    expect(detailRes.status).toBe(200);
    expect((detailRes.body.data as { id: string }).id).toBe(CARD_UUID);
  });

  it('enforces Idempotency-Key on POST issue and PATCH print mutations', async () => {
    const issueBody = JSON.stringify({ memberId: CARD_UUID, templateCode: 'STANDARD_QR' });

    await expect(
      callEndpoint('/api/v1/manager/members/id-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: issueBody,
      }),
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      callEndpoint(`/api/v1/manager/members/id-cards/${CARD_UUID}/print`, { method: 'PATCH' }),
    ).rejects.toMatchObject({ statusCode: 400 });

    const receivedKeys: string[] = [];
    server.use(
      http.post(BASE, async ({ request }) => {
        receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        const parsed = (await request.clone().json()) as { memberId: string };
        return HttpResponse.json(
          { success: true, message: 'Created', data: { id: 'card-new', memberId: parsed.memberId }, requestId: 'r-1' },
          { status: 201 },
        );
      }),
    );

    await callEndpoint('/api/v1/manager/members/id-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-idcard-retry-1' },
      body: issueBody,
    });
    await callEndpoint('/api/v1/manager/members/id-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-idcard-retry-1' },
      body: issueBody,
    });
    expect(Array.from(new Set(receivedKeys))).toEqual(['idem-idcard-retry-1']);

    const printRes = await callEndpoint(`/api/v1/manager/members/id-cards/${CARD_UUID}/print`, {
      method: 'PATCH',
      headers: { 'Idempotency-Key': 'idem-print-1' },
    });
    expect(printRes.status).toBe(200);
    expect((printRes.body.data as { printCount: number }).printCount).toBe(2);
  });

  it('supports empty, serverError, unauthorized, and timeout scenarios', async () => {
    server.use(...createManagerMembersIdCardGeneratorHandlers('empty'));
    const emptyRes = await callEndpoint('/api/v1/manager/members/id-cards/candidates');
    expect(emptyRes.body.data).toEqual([]);

    server.use(...createManagerMembersIdCardGeneratorHandlers('serverError'));
    await expect(callEndpoint('/api/v1/manager/members/id-cards')).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerMembersIdCardGeneratorHandlers('unauthorized'));
    await expect(callEndpoint('/api/v1/manager/members/id-cards/candidates')).rejects.toMatchObject({
      statusCode: 401,
    });

    server.use(...createManagerMembersIdCardGeneratorHandlers('timeout'));
    await expect(callEndpoint(`/api/v1/manager/members/id-cards/${CARD_UUID}`)).rejects.toMatchObject({
      statusCode: 504,
    });
  });
});
