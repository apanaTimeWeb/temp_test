import {
  autoReleaseManagerRenewalSeats,
  exportManagerRenewalsReport,
  fetchManagerRenewals,
  releaseManagerRenewalSeat,
  renewManagerStudentSubscription,
  sendManagerRenewalReminder,
} from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { createManagerFinanceRenewalsHandlers } from '@/app/frontend_manager/manager_finance/finance_renewals/mocks/manager_finance_renewals_handlers/ManagerFinanceRenewalsHandlers';
import { openRenewalWhatsAppReminder } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsActionHelpers';
import {
  formatRenewalsLocalIsoDate,
  sanitizeManagerRenewalsCsvCell,
} from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsCsv';
import { resolveRenewalsErrorKey } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsFormatting';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const server = setupServer();

describe('ManagerFinanceRenewals MSW handlers and helper safety', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => {
    server.resetHandlers();
    vi.restoreAllMocks();
  });
  afterAll(() => server.close());

  it('serves populated list and export-csv payloads', async () => {
    server.use(...createManagerFinanceRenewalsHandlers('populated'));
    const listRes = await fetchManagerRenewals();
    const exportRes = await exportManagerRenewalsReport();

    expect(listRes.success).toBe(true);
    if (listRes.success) expect(listRes.data).toHaveLength(1);
    expect(exportRes.success).toBe(true);
    if (exportRes.success) expect(exportRes.data.count).toBe(1);
  });

  it('serves empty list cleanly', async () => {
    server.use(...createManagerFinanceRenewalsHandlers('empty'));
    const listRes = await fetchManagerRenewals();
    expect(listRes.success).toBe(true);
    if (listRes.success) expect(listRes.data).toEqual([]);
  });

  it('propagates 500, 401, and 504 failures', async () => {
    server.use(...createManagerFinanceRenewalsHandlers('serverError'));
    await expect(fetchManagerRenewals()).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerFinanceRenewalsHandlers('unauthorized'));
    await expect(fetchManagerRenewals()).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerFinanceRenewalsHandlers('timeout'));
    await expect(fetchManagerRenewals()).rejects.toMatchObject({ statusCode: 504 });
  });

  it('forwards caller Idempotency-Key on renew, reminder, release-seat, and auto-release', async () => {
    const receivedKeys: string[] = [];
    const onRequest = ({ request }: { request: Request }) => {
      if (request.method === 'POST') receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
    };
    server.events.on('request:start', onRequest);
    try {
      server.use(...createManagerFinanceRenewalsHandlers('populated'));

      const renewRes = await renewManagerStudentSubscription(
        '11111111-1111-4111-8111-111111111111',
        { amountPaidMinor: 150000, paymentMode: 'CASH' },
        '11111111-1111-4111-8111-111111111112',
      );
      expect(renewRes.success).toBe(true);

      const remRes = await sendManagerRenewalReminder(
        '11111111-1111-4111-8111-111111111111',
        '11111111-1111-4111-8111-111111111113',
      );
      expect(remRes.success).toBe(true);

      const relRes = await releaseManagerRenewalSeat(
        '11111111-1111-4111-8111-111111111111',
        '11111111-1111-4111-8111-111111111114',
      );
      expect(relRes.success).toBe(true);

      const autoRes = await autoReleaseManagerRenewalSeats('11111111-1111-4111-8111-111111111115');
      expect(autoRes.success).toBe(true);

      expect(Array.from(new Set(receivedKeys))).toEqual([
        '11111111-1111-4111-8111-111111111112',
        '11111111-1111-4111-8111-111111111113',
        '11111111-1111-4111-8111-111111111114',
        '11111111-1111-4111-8111-111111111115',
      ]);
    } finally {
      server.events.removeListener('request:start', onRequest);
    }
  });

  it('rejects missing/invalid phones in WhatsApp helper and neutralizes CSV formulas', () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    expect(openRenewalWhatsAppReminder('', 'test')).toEqual({ ok: false, reason: 'missing_phone' });
    expect(openRenewalWhatsAppReminder('123', 'test')).toEqual({ ok: false, reason: 'invalid_phone' });
    expect(openSpy).not.toHaveBeenCalled();

    expect(sanitizeManagerRenewalsCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
    expect(sanitizeManagerRenewalsCsvCell('\t+CMD')).toBe('"\'\t+CMD"');
    expect(formatRenewalsLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(resolveRenewalsErrorKey(403, 'MANAGER.RENEWALS.FORBIDDEN', 'LOAD_FAILED')).toBe('FORBIDDEN');
    expect(resolveRenewalsErrorKey(409, 'MANAGER.RENEWALS.CONFLICT', 'RENEW_FAILED')).toBe('CONFLICT');
    expect(resolveRenewalsErrorKey(404, 'MANAGER.RENEWALS.NOT_FOUND', 'RELEASE_SEAT_FAILED')).toBe('NOT_FOUND');
    expect(resolveRenewalsErrorKey(503, 'MANAGER.RENEWALS.DATABASE_UNAVAILABLE', 'LOAD_FAILED')).toBe('SERVER_ERROR');
    expect(resolveRenewalsErrorKey(429, undefined, 'LOAD_FAILED')).toBe('RATE_LIMITED');
    expect(resolveRenewalsErrorKey(400, 'MANAGER.RENEWALS.VALIDATION_FAILED', 'RENEW_FAILED')).toBe('RENEW_FAILED');
  });
});
