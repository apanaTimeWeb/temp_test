import {
  fetchManagerCollectFeePaymentModes,
  fetchManagerCollectFeeStudentPlan,
  lookupManagerCollectFeeStudents,
  submitManagerCollectFee,
  validateManagerCollectFeeCoupon,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/api/manager_finance_collect_fee.api';
import { managerFinanceCollectFeeHandlers } from '@/app/frontend_manager/manager_finance/finance_collect_fee/mocks/manager_finance_collect_fee_handlers/ManagerFinanceCollectFeeHandlers';
import { normalizeCollectFeePhone } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeMapper';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const server = setupServer(...managerFinanceCollectFeeHandlers);

vi.mock('@/lib/api', () => ({
  apiFetch: async <T>(url: string, options?: RequestInit & { idempotencyKey?: string }) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (options?.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;
    const res = await fetch(`http://localhost${url}`, { method: options?.method ?? 'GET', headers, body: options?.body });
    return (await res.json()) as { success: boolean; message: string; data: T | null; errorCode?: string; statusCode: number; requestId?: string };
  },
}));

describe('ManagerFinanceCollectFee MSW handlers and phone safety', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('handles lookup, plan, payment modes, coupon validate, and idempotent POST collect', async () => {
    const lookup = await lookupManagerCollectFeeStudents('Aarav');
    expect(lookup.success).toBe(true);
    const plan = await fetchManagerCollectFeeStudentPlan('11111111-1111-4111-8111-111111111111');
    expect(plan.success).toBe(true);
    const modes = await fetchManagerCollectFeePaymentModes();
    expect(modes.success).toBe(true);
    const coupon = await validateManagerCollectFeeCoupon('SAVE10');
    expect(coupon.success).toBe(true);
    const submitted = await submitManagerCollectFee({ memberId: '11111111-1111-4111-8111-111111111111', amountMinor: 120000, mode: 'CASH' }, 'idem-collect-1');
    expect(submitted.success).toBe(true);
  });

  it('returns error states on 500, 401, and 504', async () => {
    for (const [status, errorCode] of [[500, 'SERVER_ERROR'], [401, 'UNAUTHORIZED'], [504, 'NETWORK_TIMEOUT']] as const) {
      server.use(http.get('*/api/v1/manager/finance/collect-fee/lookup', () => HttpResponse.json({ success: false, message: 'err', data: null, errorCode, statusCode: status, requestId: 'r' }, { status })));
      const res = await lookupManagerCollectFeeStudents('x');
      expect(res.success).toBe(false);
      if (!res.success) expect(res.errorCode).toBe(errorCode);
    }
  });

  it('rejects missing or short phone numbers', () => {
    expect(normalizeCollectFeePhone('')).toBeNull();
    expect(normalizeCollectFeePhone('1234')).toBeNull();
    expect(normalizeCollectFeePhone('9876500001')).toBe('9876500001');
    expect(normalizeCollectFeePhone('09876500001')).toBe('9876500001');
    expect(normalizeCollectFeePhone('9876500001', '91')).toBe('919876500001');
  });
});
