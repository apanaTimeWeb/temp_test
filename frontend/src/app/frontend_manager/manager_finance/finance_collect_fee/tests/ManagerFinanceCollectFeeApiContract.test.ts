import {
  lookupManagerCollectFeeStudents,
  submitManagerCollectFee,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/api/manager_finance_collect_fee.api';
import { MANAGER_FINANCE_COLLECT_FEE_LOOKUP_SCENARIO } from '@/app/frontend_manager/manager_finance/finance_collect_fee/mocks/scenarios/manager_finance_collect_fee.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerFinanceCollectFee API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates student lookup payload with Zod and encodes query', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_FINANCE_COLLECT_FEE_LOOKUP_SCENARIO,
      message: 'OK',
      requestId: 'req-1',
    });

    const res = await lookupManagerCollectFeeStudents('LIB 101');
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith('/api/v1/manager/finance/collect-fee/lookup?q=LIB%20101');
  });

  it('rejects malformed lookup payload at boundary', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { invalid: true },
      message: 'OK',
      requestId: 'req-2',
    });

    const res = await lookupManagerCollectFeeStudents('LIB-101');
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on fee collection POST', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { id: 'pay-1', receiptNumber: 'REC-101' },
      message: 'Collected',
      requestId: 'req-3',
    });

    const res = await submitManagerCollectFee(
      { memberId: 'mem-101', amountMinor: 150000, mode: 'CASH' },
      'idem-collect-1',
    );
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/finance/collect-fee',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-collect-1' }),
    );
  });
});
