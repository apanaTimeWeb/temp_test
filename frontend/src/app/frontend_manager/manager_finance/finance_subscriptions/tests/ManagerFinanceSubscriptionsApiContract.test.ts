import {
  cancelManagerSubscription,
  fetchManagerSubscriptions,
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
});
