import {
  collectManagerFine,
  exportManagerFinesReport,
  fetchManagerFinesPayments,
  waiveManagerFine,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api';
import { MANAGER_FINANCE_FINES_PAYMENTS_API } from '@/app/frontend_manager/manager_finance/finance_fines_payments/config/manager_finance_fines_payments.url_config';
import { MANAGER_FINANCE_FINES_PAYMENTS_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_fines_payments/mocks/scenarios/manager_finance_fines_payments.scenarios';
import * as apiModule from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    apiFetch: vi.fn(),
  };
});

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_finance_fines_payments.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend domain array via Zod schema on fetchManagerFinesPayments', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_FINANCE_FINES_PAYMENTS_SCENARIOS.backendDomainArray,
    });

    const res = await fetchManagerFinesPayments({ status: 'pending' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.pendingFines).toHaveLength(1);
      expect(res.data.pendingFines[0].member).toBe('Rohan Gupta');
      expect(res.data.pendingFines[0].amount).toBe(400);
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_FINANCE_FINES_PAYMENTS_API.LIST}?status=pending`,
      { method: 'GET' },
    );
  });

  it('returns invalidContractResponse when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-bad',
      data: 'unexpected-string',
    });

    const res = await fetchManagerFinesPayments();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on waiveManagerFine and collectManagerFine', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: MANAGER_FINANCE_FINES_PAYMENTS_SCENARIOS.backendDomainArray[0],
    });

    const waiveRes = await waiveManagerFine(
      'fine-2',
      { reason: 'Student hardship', waiveAmountMinor: 100 },
      'idem-waive-1',
    );
    expect(waiveRes.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_FINES_PAYMENTS_API.WAIVE('fine-2'),
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-waive-1' }),
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: { ...MANAGER_FINANCE_FINES_PAYMENTS_SCENARIOS.backendDomainArray[0], status: 'PAID' },
    });

    const collectRes = await collectManagerFine(
      'fine-2',
      { amountPaidMinor: 400, paymentMode: 'CASH' },
      'idem-collect-2',
    );
    expect(collectRes.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_FINES_PAYMENTS_API.COLLECT('fine-2'),
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-collect-2' }),
    );
  });

  it('validates CSV export payload on exportManagerFinesReport', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-4',
      data: { filename: 'fines.csv', csv: 'id,amount\nfine-2,400', count: 1 },
    });

    const res = await exportManagerFinesReport();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('fines.csv');
      expect(res.data.count).toBe(1);
    }
  });
});
