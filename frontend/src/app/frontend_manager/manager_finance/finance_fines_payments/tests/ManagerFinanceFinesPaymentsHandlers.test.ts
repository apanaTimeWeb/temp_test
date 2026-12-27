import {
  collectManagerFine,
  createManagerFine,
  exportManagerFinesReport,
  fetchManagerFineMemberCandidates,
  fetchManagerFinesKpis,
  fetchManagerFinesPayments,
  fetchManagerPaymentsLedger,
  setManagerFineRenewalFlag,
  waiveManagerFine,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api';
import { managerFinanceFinesPaymentsHandlers } from '@/app/frontend_manager/manager_finance/finance_fines_payments/mocks/manager_finance_fines_payments_handlers/ManagerFinanceFinesPaymentsHandlers';
import {
  escapeFinesCsvCell,
  formatFinesLocalIsoDate,
  normalizeFinesPhone,
  shareReceiptViaEmail,
  shareReceiptViaSms,
  shareReceiptViaWhatsApp,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsExportAndShare';
import { resolveFinesErrorKey } from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsFormatting';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const server = setupServer(...managerFinanceFinesPaymentsHandlers);

vi.mock('@/lib/api', () => ({
  apiFetch: async <T>(url: string, options?: RequestInit & { idempotencyKey?: string }) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (options?.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;
    const res = await fetch(`http://localhost${url}`, { method: options?.method ?? 'GET', headers, body: options?.body });
    return (await res.json()) as { success: boolean; message: string; data: T | null; errorCode?: string; statusCode: number; requestId?: string };
  },
}));

describe('ManagerFinanceFinesPayments MSW handlers, CSV escaping & share safety', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('handles all 9 MSW endpoints (LIST, KPIS, PAYMENTS, MEMBERS, CREATE, RENEWAL_FLAG, EXPORT_CSV, WAIVE, COLLECT) with Idempotency-Key', async () => {
    expect((await fetchManagerFinesPayments()).success).toBe(true);
    expect((await fetchManagerFinesKpis()).success).toBe(true);
    expect((await fetchManagerPaymentsLedger()).success).toBe(true);
    expect((await fetchManagerFineMemberCandidates()).success).toBe(true);
    expect((await exportManagerFinesReport()).success).toBe(true);
    expect((await createManagerFine({ memberId: '22222222-2222-4222-8222-222222222222', fineType: 'LATE_FEE', amountMinor: 15000 }, 'idem-cr-1')).success).toBe(true);
    expect((await setManagerFineRenewalFlag('11111111-1111-4111-8111-111111111111', true, 'idem-rf-1')).success).toBe(true);
    expect((await waiveManagerFine('11111111-1111-4111-8111-111111111111', { reason: 'ok' }, 'idem-w-1')).success).toBe(true);
    expect((await collectManagerFine('11111111-1111-4111-8111-111111111111', { amountPaidMinor: 15000, paymentMode: 'CASH' }, 'idem-c-1')).success).toBe(true);
    const missingKey = await createManagerFine({ memberId: '22222222-2222-4222-8222-222222222222', fineType: 'LATE_FEE', amountMinor: 15000 }, '');
    expect(missingKey.success).toBe(false);
    if (!missingKey.success) {
      expect(missingKey.statusCode).toBe(400);
      expect(missingKey.errorCode).toBe('MISSING_IDEMPOTENCY_KEY');
    }
  });

  it('handles 500, 401, and 504 failures cleanly', async () => {
    for (const [status, errorCode] of [[500, 'SERVER_ERROR'], [401, 'UNAUTHORIZED'], [504, 'NETWORK_TIMEOUT']] as const) {
      server.use(http.get('*/api/v1/manager/finance/fines-payments', () => HttpResponse.json({ success: false, message: 'err', data: null, errorCode, statusCode: status, requestId: 'r' }, { status })));
      const res = await fetchManagerFinesPayments();
      expect(res.success).toBe(false);
      if (!res.success) expect(res.errorCode).toBe(errorCode);
    }
  });

  it('neutralizes CSV formulas and guards invalid phone/email shares', () => {
    expect(escapeFinesCsvCell('=HYPERLINK("evil")')).toBe(`"'=HYPERLINK(""evil"")"`);
    expect(escapeFinesCsvCell('\t+cmd')).toBe(`"'\t+cmd"`);
    expect(escapeFinesCsvCell('  =CMD()')).toBe(`"'  =CMD()"`);
    expect(formatFinesLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(resolveFinesErrorKey(403, 'MANAGER.FINES.FORBIDDEN', 'LOAD_FAILED')).toBe('FORBIDDEN');
    expect(resolveFinesErrorKey(409, 'MANAGER.FINES.CONFLICT', 'WAIVE_FAILED')).toBe('CONFLICT');
    expect(resolveFinesErrorKey(404, 'MANAGER.FINES.NOT_FOUND', 'COLLECT_FAILED')).toBe('NOT_FOUND');
    expect(resolveFinesErrorKey(503, 'MANAGER.FINES.DATABASE_UNAVAILABLE', 'LOAD_FAILED')).toBe('SERVER_ERROR');
    expect(resolveFinesErrorKey(429, undefined, 'LOAD_FAILED')).toBe('RATE_LIMITED');
    expect(resolveFinesErrorKey(400, 'MANAGER.FINES.VALIDATION_FAILED', 'WAIVE_FAILED')).toBe('WAIVE_FAILED');
    expect(normalizeFinesPhone('')).toBeNull();
    expect(normalizeFinesPhone('9876500001')).toBe('9876500001');
    expect(normalizeFinesPhone('9876500001', '91')).toBe('919876500001');

    const badReceipt = { id: '1', receiptNumber: 'R1', txnId: 'T1', member: 'A', plan: 'P', lateFee: 0, amount: 100, mode: 'CASH', date: '2026-12-01', status: 'PAID', phone: '', email: 'invalid', collectedBy: 'M' };
    expect(shareReceiptViaWhatsApp(badReceipt, String)).toBe(false);
    expect(shareReceiptViaEmail(badReceipt, String)).toBe(false);
    expect(shareReceiptViaSms(badReceipt)).toBe(false);
  });
});
