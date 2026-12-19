import {
  deductManagerSecurityDeposit,
  exportManagerSecurityDepositsReport,
  fetchManagerSecurityDeposits,
  refundManagerSecurityDeposit,
} from '@/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.api';
import { createManagerFinanceSecurityDepositsHandlers } from '@/app/frontend_manager/manager_finance/finance_security_deposits/mocks/manager_finance_security_deposits_handlers/ManagerFinanceSecurityDepositsHandlers';
import { sanitizeManagerSecurityDepositsCsvCell } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsCsv';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

describe('ManagerFinanceSecurityDeposits MSW handlers and CSV safety', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves populated list and export-csv payloads', async () => {
    server.use(...createManagerFinanceSecurityDepositsHandlers('populated'));
    const listRes = await fetchManagerSecurityDeposits();
    const exportRes = await exportManagerSecurityDepositsReport();

    expect(listRes.success).toBe(true);
    if (listRes.success) expect(listRes.data).toHaveLength(1);
    expect(exportRes.success).toBe(true);
    if (exportRes.success) expect(exportRes.data.count).toBe(1);
  });

  it('serves empty list cleanly', async () => {
    server.use(...createManagerFinanceSecurityDepositsHandlers('empty'));
    const listRes = await fetchManagerSecurityDeposits();
    expect(listRes.success).toBe(true);
    if (listRes.success) expect(listRes.data).toEqual([]);
  });

  it('propagates 500, 401, and 504 failures', async () => {
    server.use(...createManagerFinanceSecurityDepositsHandlers('serverError'));
    await expect(fetchManagerSecurityDeposits()).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerFinanceSecurityDepositsHandlers('unauthorized'));
    await expect(fetchManagerSecurityDeposits()).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerFinanceSecurityDepositsHandlers('timeout'));
    await expect(fetchManagerSecurityDeposits()).rejects.toMatchObject({ statusCode: 504 });
  });

  it('forwards caller Idempotency-Key on deduct and refund mutations', async () => {
    const receivedKeys: string[] = [];
    const onRequest = ({ request }: { request: Request }) => {
      if (request.method === 'POST') receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
    };
    server.events.on('request:start', onRequest);
    try {
      server.use(...createManagerFinanceSecurityDepositsHandlers('populated'));

      const deductRes = await deductManagerSecurityDeposit(
        '11111111-1111-4111-8111-111111111111',
        15000,
        'Locker key lost',
        '11111111-1111-4111-8111-111111111112',
      );
      expect(deductRes.success).toBe(true);

      const refundRes = await refundManagerSecurityDeposit(
        '11111111-1111-4111-8111-111111111111',
        'UPI',
        '11111111-1111-4111-8111-111111111113',
        'Exit cleared',
      );
      expect(refundRes.success).toBe(true);
      if (refundRes.success) expect(refundRes.data.status).toBe('refunded');

      expect(Array.from(new Set(receivedKeys))).toEqual([
        '11111111-1111-4111-8111-111111111112',
        '11111111-1111-4111-8111-111111111113',
      ]);
    } finally {
      server.events.removeListener('request:start', onRequest);
    }
  });

  it('neutralizes CSV formula prefixes including CR and TAB', () => {
    expect(sanitizeManagerSecurityDepositsCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
    expect(sanitizeManagerSecurityDepositsCsvCell('\t+CMD')).toBe('"\'\t+CMD"');
  });
});
