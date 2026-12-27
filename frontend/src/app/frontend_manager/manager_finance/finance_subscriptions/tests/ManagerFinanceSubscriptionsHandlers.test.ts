import {
  cancelManagerSubscription,
  dispatchManagerSubscriptionsBulkNotify,
  fetchManagerSubscriptionOptions,
  fetchManagerSubscriptions,
  renewManagerSubscription,
  upgradeManagerSubscription,
} from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import { createManagerFinanceSubscriptionsHandlers } from '@/app/frontend_manager/manager_finance/finance_subscriptions/mocks/manager_finance_subscriptions_handlers/ManagerFinanceSubscriptionsHandlers';
import { sanitizeManagerSubscriptionsCsvCell } from '@/app/frontend_manager/manager_finance/finance_subscriptions/utils/ManagerFinanceSubscriptionsCsv';
import { resolveSubscriptionsErrorKey } from '@/app/frontend_manager/manager_finance/finance_subscriptions/utils/ManagerFinanceSubscriptionsFormatting';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

describe('ManagerFinanceSubscriptions MSW handlers and CSV safety', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves populated and empty subscription lists', async () => {
    server.use(...createManagerFinanceSubscriptionsHandlers('populated'));
    const popRes = await fetchManagerSubscriptions();
    expect(popRes.success).toBe(true);
    if (popRes.success) expect(popRes.data).toHaveLength(1);

    const optRes = await fetchManagerSubscriptionOptions();
    expect(optRes.success).toBe(true);
    if (optRes.success) expect(optRes.data.plans).toHaveLength(1);

    const notifyRes = await dispatchManagerSubscriptionsBulkNotify(
      { channel: 'EMAIL', subscriptionIds: ['11111111-1111-4111-8111-111111111111'] },
      '11111111-1111-4111-8111-111111111199',
    );
    expect(notifyRes.success).toBe(true);

    server.use(...createManagerFinanceSubscriptionsHandlers('empty'));
    const emptyRes = await fetchManagerSubscriptions();
    expect(emptyRes.success).toBe(true);
    if (emptyRes.success) expect(emptyRes.data).toEqual([]);
  });

  it('propagates 500, 401, and 504 failures', async () => {
    server.use(...createManagerFinanceSubscriptionsHandlers('serverError'));
    await expect(fetchManagerSubscriptions()).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerFinanceSubscriptionsHandlers('unauthorized'));
    await expect(fetchManagerSubscriptions()).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerFinanceSubscriptionsHandlers('timeout'));
    await expect(fetchManagerSubscriptions()).rejects.toMatchObject({ statusCode: 504 });
  });

  it('forwards caller Idempotency-Key on renew, upgrade, and cancel mutations', async () => {
    const receivedKeys: string[] = [];
    const onRequest = ({ request }: { request: Request }) => {
      if (request.method === 'POST' || request.method === 'PATCH') {
        receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
      }
    };
    server.events.on('request:start', onRequest);
    try {
      server.use(...createManagerFinanceSubscriptionsHandlers('populated'));

      const renewRes = await renewManagerSubscription(
        '11111111-1111-4111-8111-111111111111',
        { months: 3, amountPaidMinor: 427500, paymentMode: 'UPI' },
        '11111111-1111-4111-8111-111111111112',
      );
      expect(renewRes.success).toBe(true);

      const upgradeRes = await upgradeManagerSubscription(
        '11111111-1111-4111-8111-111111111111',
        { newPlanName: 'Full Day Shift', newShiftName: 'Full Day', netPayableMinor: 35000, paymentMode: 'UPI' },
        '11111111-1111-4111-8111-111111111113',
      );
      expect(upgradeRes.success).toBe(true);

      const cancelRes = await cancelManagerSubscription(
        '11111111-1111-4111-8111-111111111111',
        '11111111-1111-4111-8111-111111111114',
      );
      expect(cancelRes.success).toBe(true);
      if (cancelRes.success) expect(cancelRes.data.status).toBe('cancelled');

      expect(Array.from(new Set(receivedKeys))).toEqual([
        '11111111-1111-4111-8111-111111111112',
        '11111111-1111-4111-8111-111111111113',
        '11111111-1111-4111-8111-111111111114',
      ]);
    } finally {
      server.events.removeListener('request:start', onRequest);
    }
  });

  it('neutralizes CSV formula prefixes including CR and TAB', () => {
    expect(sanitizeManagerSubscriptionsCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
    expect(sanitizeManagerSubscriptionsCsvCell('\t+CMD')).toBe('"\'\t+CMD"');
    expect(resolveSubscriptionsErrorKey(403, 'MANAGER.SUBSCRIPTIONS.FORBIDDEN', 'LOAD_FAILED')).toBe('FORBIDDEN');
    expect(resolveSubscriptionsErrorKey(409, 'MANAGER.SUBSCRIPTIONS.CONFLICT', 'CANCEL_FAILED')).toBe('CONFLICT');
    expect(resolveSubscriptionsErrorKey(404, 'MANAGER.SUBSCRIPTIONS.NOT_FOUND', 'RENEW_FAILED')).toBe('NOT_FOUND');
    expect(resolveSubscriptionsErrorKey(503, 'MANAGER.SUBSCRIPTIONS.DATABASE_UNAVAILABLE', 'LOAD_FAILED')).toBe('SERVER_ERROR');
    expect(resolveSubscriptionsErrorKey(429, undefined, 'LOAD_FAILED')).toBe('RATE_LIMITED');
    expect(resolveSubscriptionsErrorKey(400, 'MANAGER.SUBSCRIPTIONS.VALIDATION_FAILED', 'UPGRADE_FAILED')).toBe('UPGRADE_FAILED');
  });
});
