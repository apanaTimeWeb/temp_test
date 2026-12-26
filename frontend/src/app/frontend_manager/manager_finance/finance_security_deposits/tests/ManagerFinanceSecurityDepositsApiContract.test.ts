import {
  deductManagerSecurityDeposit,
  exportManagerSecurityDepositsReport,
  fetchManagerSecurityDeposits,
  refundManagerSecurityDeposit,
} from '@/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.api';
import { MANAGER_FINANCE_SECURITY_DEPOSITS_API } from '@/app/frontend_manager/manager_finance/finance_security_deposits/config/manager_finance_security_deposits.url_config';
import { MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_security_deposits/mocks/scenarios/manager_finance_security_deposits.scenarios';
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

describe('manager_finance_security_deposits.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend domain rows via Zod schema on fetchManagerSecurityDeposits', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS.backendDomainRows,
    });

    const res = await fetchManagerSecurityDeposits({ status: 'held' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].id).toBe(201);
      expect(res.data[0].depositAmount).toBe(3000);
      expect(res.data[0].deductionAmount).toBe(500);
      expect(res.data[0].status).toBe('held');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      `${MANAGER_FINANCE_SECURITY_DEPOSITS_API.LIST}?status=held`,
      { method: 'GET' },
    );
  });

  it('returns invalidContractResponse when payload fails Zod validation', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-bad',
      data: { bad: true },
    });

    const res = await fetchManagerSecurityDeposits();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on refund and deduct mutations', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: { ...MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS.backendDomainRows[0], status: 'REFUNDED' },
    });
    const refunded = await refundManagerSecurityDeposit('201', 'UPI', 'idem-refund-1', 'Exit', {
      referenceId: 'UTR-991',
      deductionAmountMinor: 15000,
      deductionReason: 'Desk scratch',
    });
    expect(refunded.success).toBe(true);
    if (refunded.success) {
      expect(refunded.data.status).toBe('refunded');
    }
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_SECURITY_DEPOSITS_API.REFUND('201'),
      expect.objectContaining({
        method: 'POST',
        idempotencyKey: 'idem-refund-1',
        body: JSON.stringify({
          mode: 'UPI',
          reason: 'Exit',
          referenceId: 'UTR-991',
          deductionAmountMinor: 15000,
          deductionReason: 'Desk scratch',
        }),
      }),
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS.backendDomainRows[0],
    });
    const deducted = await deductManagerSecurityDeposit('201', 500, 'Damaged locker', 'idem-deduct-2');
    expect(deducted.success).toBe(true);
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_FINANCE_SECURITY_DEPOSITS_API.DEDUCT('201'),
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-deduct-2' }),
    );
  });

  it('validates CSV export payload on exportManagerSecurityDepositsReport', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-4',
      data: { filename: 'deposits.csv', csv: 'id,studentName\n201,Rohan', count: 1 },
    });

    const res = await exportManagerSecurityDepositsReport();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('deposits.csv');
      expect(res.data.count).toBe(1);
    }
  });
});
