import {
  checkManagerAutoSuspendKioskAccess,
  exportManagerAutoSuspendReport,
  fetchManagerAutoSuspendList,
  reinstateManagerAutoSuspendStudent,
  suspendManagerAutoSuspendStudent,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/api/manager_finance_auto_suspend.api';
import { MANAGER_FINANCE_AUTO_SUSPEND_API } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/config/manager_finance_auto_suspend.url_config';
import { managerFinanceAutoSuspendHandlers } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/mocks/manager_finance_auto_suspend_handlers/ManagerFinanceAutoSuspendHandlers';
import {
  dispatchBulkSuspendedWhatsApp,
  escapeAutoSuspendCsvCell,
  formatAutoSuspendLocalIsoDate,
  normalizeWhatsAppDigits,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/utils/ManagerFinanceAutoSuspendCsvAndWhatsapp';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const server = setupServer(...managerFinanceAutoSuspendHandlers);

vi.mock('@/lib/api', () => ({
  createIdempotencyKey: () => '11111111-1111-4111-8111-111111111199',
  apiFetch: async <T>(url: string, options?: RequestInit & { idempotencyKey?: string }) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (options?.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;
    const res = await fetch(`http://localhost${url}`, {
      method: options?.method ?? 'GET',
      headers,
      body: options?.body,
    });
    return (await res.json()) as {
      success: boolean;
      message: string;
      data: T | null;
      errorCode?: string;
      statusCode: number;
      requestId?: string;
    };
  },
}));

describe('ManagerFinanceAutoSuspend MSW handlers and phone safety', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('returns populated rows via Zod validation', async () => {
    const res = await fetchManagerAutoSuspendList();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.rows.length).toBeGreaterThan(0);
    }
  });

  it('handles empty, 500, 401, and 504 error states', async () => {
    server.use(
      http.get(`*${MANAGER_FINANCE_AUTO_SUSPEND_API.LIST}`, () =>
        HttpResponse.json({ success: true, message: 'OK', data: [], requestId: 'r-empty' }),
      ),
    );
    const empty = await fetchManagerAutoSuspendList();
    expect(empty.success).toBe(true);
    if (empty.success) expect(empty.data.rows).toEqual([]);

    for (const [status, errorCode] of [
      [500, 'SERVER_ERROR'],
      [401, 'UNAUTHORIZED'],
      [504, 'NETWORK_TIMEOUT'],
    ] as const) {
      server.use(
        http.get(`*${MANAGER_FINANCE_AUTO_SUSPEND_API.LIST}`, () =>
          HttpResponse.json({ success: false, message: 'err', data: null, errorCode, statusCode: status, requestId: 'r' }, { status }),
        ),
      );
      const err = await fetchManagerAutoSuspendList();
      expect(err.success).toBe(false);
      if (!err.success) {
        expect(err.statusCode).toBe(status);
        expect(err.errorCode).toBe(errorCode);
      }
    }
  });

  it('forwards Idempotency-Key on suspend/reinstate and covers export-csv + kiosk-check', async () => {
    const s = await suspendManagerAutoSuspendStudent('301', 'idem-1', 'overdue');
    expect(s.success).toBe(true);
    const r = await reinstateManagerAutoSuspendStudent('301', 'idem-2');
    expect(r.success).toBe(true);
    const exp = await exportManagerAutoSuspendReport();
    expect(exp.success).toBe(true);
    const kiosk = await checkManagerAutoSuspendKioskAccess('11111111-1111-4111-8111-111111111111');
    expect(kiosk.success).toBe(true);
    if (kiosk.success) expect(kiosk.data.allowed).toBe(true);
  });

  it('rejects missing/short phone numbers instead of falling back to fake digits', () => {
    expect(normalizeWhatsAppDigits('')).toBeNull();
    expect(normalizeWhatsAppDigits('12345')).toBeNull();
    expect(normalizeWhatsAppDigits('9876500001')).toBe('9876500001');
    expect(normalizeWhatsAppDigits('09876500001')).toBe('9876500001');
    expect(normalizeWhatsAppDigits('9876500001', '91')).toBe('919876500001');

    const result = dispatchBulkSuspendedWhatsApp(
      [{ id: 1, studentId: 1, studentName: 'No Phone', smartId: 'S1', seat: 'A1', shift: 'Morning', daysOverdue: 5, suspendedSince: '2026-10-01', phone: '' }],
      () => 'test',
    );
    expect(result).toEqual({ opened: false, skippedNoPhone: 1 });
  });

  it('formats local ISO CSV filenames and neutralizes leading-whitespace formula payloads', () => {
    expect(formatAutoSuspendLocalIsoDate(new Date(2026, 11, 21))).toBe('2026-12-21');
    expect(formatAutoSuspendLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(escapeAutoSuspendCsvCell('  =SUM(A1:A2)')).toBe(`"'  =SUM(A1:A2)"`);
    expect(escapeAutoSuspendCsvCell('\t@cmd')).toBe(`"'\t@cmd"`);
  });
});
