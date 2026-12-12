import { fetchAdminPlans } from '@/app/frontend_admin/admin_members/members_plans/api/admin_members_plans_api';
import { ADMIN_PLANS_API_LIST } from '@/app/frontend_admin/admin_members/members_plans/config/admin_members_plans.url_config';
import { apiFetch } from '@/app/frontend_admin/lib/api';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/app/frontend_admin/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: vi.fn(() => 'idem-test'),
}));

describe('fetchAdminPlans API contract boundary', () => {
  afterEach(() => vi.clearAllMocks());

  it('calls the configured plans endpoint and maps valid records', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: [{ id: 'plan-1', name: 'Monthly Desk', priceMinor: 350000, durationDays: 30, status: 'ACTIVE' }],
    });
    const plans = await fetchAdminPlans();
    expect(ADMIN_PLANS_API_LIST).toBe('/api/v1/admin/members/plans');
    expect(apiFetch).toHaveBeenCalledWith(ADMIN_PLANS_API_LIST);
    expect(plans).toHaveLength(1);
    expect(plans[0]?.name).toBe('Monthly Desk');
    expect(plans[0]?.status).toBe('Active');
  });

  it('rejects malformed envelopes via Zod schema validation', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(undefined);
    await expect(fetchAdminPlans()).rejects.toThrow();
  });
});
