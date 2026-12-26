import {
  createManagerPaymentPromise,
  exportManagerPaymentPromisesReport,
  fetchManagerPaymentPromiseMembers,
  fetchManagerPaymentPromises,
  markManagerPaymentPromisePaid,
  updateManagerPaymentPromise,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.api';
import { createManagerFinancePaymentPromisesHandlers } from '@/app/frontend_manager/manager_finance/finance_payment_promises/mocks/manager_finance_payment_promises_handlers/ManagerFinancePaymentPromisesHandlers';
import { sanitizeManagerPaymentPromisesCsvCell } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesCsv';
import {
  formatPaymentPromisesLocalIsoDate,
  resolvePaymentPromisesErrorKey,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesFormatting';
import {
  dispatchBulkPromiseWhatsApp,
  openPromiseWhatsAppReminder,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesHelpers';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const server = setupServer();

describe('ManagerFinancePaymentPromises MSW handlers and helper safety', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => {
    server.resetHandlers();
    vi.restoreAllMocks();
  });
  afterAll(() => server.close());

  it('serves populated list, members, and export-csv payloads', async () => {
    server.use(...createManagerFinancePaymentPromisesHandlers('populated'));
    const listRes = await fetchManagerPaymentPromises();
    const membersRes = await fetchManagerPaymentPromiseMembers();
    const exportRes = await exportManagerPaymentPromisesReport();

    expect(listRes.success).toBe(true);
    if (listRes.success) expect(listRes.data).toHaveLength(1);
    expect(membersRes.success).toBe(true);
    if (membersRes.success) expect(membersRes.data).toHaveLength(1);
    expect(exportRes.success).toBe(true);
    if (exportRes.success) expect(exportRes.data.count).toBe(1);
  });

  it('serves empty list and member candidates cleanly', async () => {
    server.use(...createManagerFinancePaymentPromisesHandlers('empty'));
    const listRes = await fetchManagerPaymentPromises();
    const membersRes = await fetchManagerPaymentPromiseMembers();

    expect(listRes.success).toBe(true);
    if (listRes.success) expect(listRes.data).toEqual([]);
    expect(membersRes.success).toBe(true);
    if (membersRes.success) expect(membersRes.data).toEqual([]);
  });

  it('propagates 500, 401, and 504 failures', async () => {
    server.use(...createManagerFinancePaymentPromisesHandlers('serverError'));
    await expect(fetchManagerPaymentPromises()).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerFinancePaymentPromisesHandlers('unauthorized'));
    await expect(fetchManagerPaymentPromises()).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerFinancePaymentPromisesHandlers('timeout'));
    await expect(fetchManagerPaymentPromises()).rejects.toMatchObject({ statusCode: 504 });
  });

  it('forwards caller Idempotency-Key on create, update, and mark-paid mutations', async () => {
    const receivedKeys: string[] = [];
    const onRequest = ({ request }: { request: Request }) => {
      if (request.method === 'POST' || request.method === 'PATCH') {
        receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
      }
    };
    server.events.on('request:start', onRequest);
    try {
      server.use(...createManagerFinancePaymentPromisesHandlers('populated'));

      const created = await createManagerPaymentPromise(
        { memberId: '11111111-1111-4111-8111-111111111111', promisedAmountMinor: 150000, expectedDate: '2026-04-25' },
        '11111111-1111-4111-8111-111111111112',
      );
      expect(created.success).toBe(true);

      const updated = await updateManagerPaymentPromise(
        '11111111-1111-4111-8111-111111111113',
        { expectedDate: '2026-04-30' },
        '11111111-1111-4111-8111-111111111114',
      );
      expect(updated.success).toBe(true);

      const paid = await markManagerPaymentPromisePaid(
        '11111111-1111-4111-8111-111111111113',
        '11111111-1111-4111-8111-111111111115',
      );
      expect(paid.success).toBe(true);
      if (paid.success) expect(paid.data.status).toBe('fulfilled');

      expect(Array.from(new Set(receivedKeys))).toEqual([
        '11111111-1111-4111-8111-111111111112',
        '11111111-1111-4111-8111-111111111114',
        '11111111-1111-4111-8111-111111111115',
      ]);
    } finally {
      server.events.removeListener('request:start', onRequest);
    }
  });

  it('rejects missing/invalid phones in WhatsApp helpers and neutralizes CSV formulas', () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const missing = openPromiseWhatsAppReminder({
      id: 'promise-test-1',
      studentName: 'No Phone Student',
      smartId: 'LIB-1',
      promisedAmount: 100000,
      expectedDate: '2026-04-25',
      daysUntilDue: 0,
      timesChanged: 0,
      status: 'pending',
    });
    expect(missing).toEqual({ ok: false, reason: 'missing_phone' });
    expect(openSpy).not.toHaveBeenCalled();

    const bulkNone = dispatchBulkPromiseWhatsApp([
      {
        id: 'promise-test-1',
        studentName: 'No Phone Student',
        smartId: 'LIB-1',
        promisedAmount: 100000,
        expectedDate: '2026-04-25',
        daysUntilDue: 0,
        timesChanged: 0,
        status: 'pending',
      },
    ]);
    expect(bulkNone).toEqual({ opened: false, validCount: 0, skippedCount: 1, reason: 'none_valid' });

    expect(sanitizeManagerPaymentPromisesCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
    expect(sanitizeManagerPaymentPromisesCsvCell('\t+CMD')).toBe('"\'\t+CMD"');
    expect(formatPaymentPromisesLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(resolvePaymentPromisesErrorKey(403, 'MANAGER.PTP.FORBIDDEN', 'LOAD_FAILED')).toBe('FORBIDDEN');
    expect(resolvePaymentPromisesErrorKey(409, 'MANAGER.PTP.CONFLICT', 'UPDATE_FAILED')).toBe('CONFLICT');
    expect(resolvePaymentPromisesErrorKey(404, 'MANAGER.PTP.NOT_FOUND', 'MARK_PAID_FAILED')).toBe('NOT_FOUND');
    expect(resolvePaymentPromisesErrorKey(503, 'MANAGER.PTP.DATABASE_UNAVAILABLE', 'LOAD_FAILED')).toBe('SERVER_ERROR');
    expect(resolvePaymentPromisesErrorKey(429, undefined, 'LOAD_FAILED')).toBe('RATE_LIMITED');
    expect(resolvePaymentPromisesErrorKey(400, 'MANAGER.PTP.VALIDATION_FAILED', 'CREATE_FAILED')).toBe('CREATE_FAILED');
  });
});
