import {
  fetchManagerCollectFeePaymentModes,
  fetchManagerCollectFeeStudentPlan,
  lookupManagerCollectFeeStudents,
  submitManagerCollectFee,
  validateManagerCollectFeeCoupon,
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
    expect(mockedApiFetch).toHaveBeenCalledWith('/api/v1/manager/finance/collect-fee/lookup?q=LIB+101&page=1&limit=100');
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

  it('parses real backend lookup fields (dueFeeMinor, shiftName, seatNumber, validUpto) and plan/modes endpoints', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          smartId: 'LIB-501',
          name: 'Meera',
          phone: '9876500000',
          branchId: '22222222-2222-4222-8222-222222222222',
          planName: null,
          shiftName: 'Morning',
          seatNumber: 'S-10',
          validUpto: '2026-12-31',
          status: 'ACTIVE',
          dueFeeMinor: 240000,
          totalPaidMinor: 120000,
          currency: 'INR',
          feeStatus: 'DUE',
        },
      ],
      message: 'OK',
      requestId: 'req-4',
    });

    const lookupRes = await lookupManagerCollectFeeStudents('Meera');
    expect(lookupRes.success).toBe(true);
    if (lookupRes.success && Array.isArray(lookupRes.data)) {
      expect(lookupRes.data[0].dueFeeMinor).toBe(240000);
      expect(lookupRes.data[0].shiftName).toBe('Morning');
      expect(lookupRes.data[0].seatNumber).toBe('S-10');
    }

    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: {
        studentId: '11111111-1111-4111-8111-111111111111',
        planName: 'Quarterly Pro',
        planPriceMinor: 360000,
        planDurationDays: 90,
        dueFeeMinor: 240000,
        expiryDate: '2026-12-31',
      },
      message: 'OK',
      requestId: 'req-5',
    });
    const planRes = await fetchManagerCollectFeeStudentPlan('11111111-1111-4111-8111-111111111111');
    expect(planRes.success).toBe(true);
    if (planRes.success) {
      expect(planRes.data.dueFeeMinor).toBe(240000);
      expect(planRes.data.planDurationDays).toBe(90);
    }

    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: ['CASH', 'UPI', 'CARD'],
      message: 'OK',
      requestId: 'req-6',
    });
    const modesRes = await fetchManagerCollectFeePaymentModes();
    expect(modesRes.success).toBe(true);
    if (modesRes.success) {
      expect(modesRes.data).toEqual(['CASH', 'UPI', 'CARD']);
    }

    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: {
        couponId: '44444444-4444-4444-8444-444444444444',
        code: 'DIS-100',
        discountType: 'FLAT',
        discountValue: 100,
        discountMinor: 10000,
        currency: 'INR',
        branchApplicability: 'MAIN BRANCH PAAN',
        validUntil: '2026-12-24',
      },
      message: 'OK',
      requestId: 'req-7',
    });
    const couponRes = await validateManagerCollectFeeCoupon(
      'DIS-100',
      '11111111-1111-4111-8111-111111111111',
      120000,
    );
    expect(couponRes.success).toBe(true);
    if (couponRes.success) {
      expect(couponRes.data.discountMinor).toBe(10000);
      expect(mockedApiFetch).toHaveBeenLastCalledWith(
        '/api/v1/manager/finance/collect-fee/coupons/validate?code=DIS-100&memberId=11111111-1111-4111-8111-111111111111&amountMinor=120000',
      );
    }
  });
});
