import {
  cancelManagerSubscription,
  fetchManagerSubscriptions,
  renewManagerSubscription,
  upgradeManagerSubscription,
} from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import { MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST } from '@/app/frontend_manager/manager_finance/finance_subscriptions/mocks/scenarios/manager_finance_subscriptions.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerFinanceSubscriptions API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates and normalizes subscriptions payload with Zod', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST,
      message: 'OK',
      requestId: 'req-1',
    });

    const res = await fetchManagerSubscriptions();
    expect(res.success).toBe(true);
    if (res.success && Array.isArray(res.data)) {
      expect(res.data).toHaveLength(1);
      expect(res.data[0]?.total).toBe(150000);
      expect(res.data[0]?.status).toBe('active');
    }
  });

  it('rejects malformed subscriptions payload at boundary', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { invalidShape: true },
      message: 'OK',
      requestId: 'req-2',
    });

    const res = await fetchManagerSubscriptions();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on subscription cancellation PATCH', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { id: 'sub-101', status: 'CANCELLED' },
      message: 'Cancelled',
      requestId: 'req-3',
    });

    await cancelManagerSubscription('sub-101', 'idem-sub-cancel-1');
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/finance/subscriptions/sub-101/cancel',
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-sub-cancel-1' }),
    );
  });

  it('forwards mandatory idempotencyKey and normalizes response on subscription renewal POST', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: {
        id: 'sub-101',
        studentName: 'Aarav Sharma',
        smartId: 'SM-101',
        plan: 'Basic Plan',
        shift: 'Morning',
        startDate: '2026-12-15',
        endDate: '2027-01-15',
        daysLeft: 31,
        base: 80000,
        discount: 0,
        total: 80000,
        paid: 80000,
        due: 0,
        status: 'active',
      },
      message: 'Renewed',
      requestId: 'req-4',
    });

    const res = await renewManagerSubscription(
      'sub-101',
      { months: 1, amountPaidMinor: 80000, discountMinor: 0, paymentMode: 'UPI' },
      'idem-sub-renew-1'
    );
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/finance/subscriptions/sub-101/renew',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-sub-renew-1' }),
    );
  });

  it('forwards mandatory idempotencyKey and normalizes response on subscription upgrade POST', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: {
        id: 'sub-101',
        studentName: 'Aarav Sharma',
        smartId: 'SM-101',
        plan: 'Premium Plan',
        shift: 'Full Day',
        startDate: '2026-12-01',
        endDate: '2027-01-01',
        daysLeft: 17,
        base: 150000,
        discount: 0,
        total: 150000,
        paid: 150000,
        due: 0,
        status: 'active',
      },
      message: 'Upgraded',
      requestId: 'req-5',
    });

    const res = await upgradeManagerSubscription(
      'sub-101',
      { newPlanName: 'Premium Plan', newShiftName: 'Full Day', netPayableMinor: 70000, paymentMode: 'CASH' },
      'idem-sub-upgrade-1'
    );
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/finance/subscriptions/sub-101/upgrade',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-sub-upgrade-1' }),
    );
  });
});
