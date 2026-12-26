import { fetchAdminPlans, fetchAdminPlansKpis, updateAdminPlan } from '@/app/frontend_admin/admin_members/members_plans/api/admin_members_plans_api';
import { ADMIN_MEMBERS_PLANS_API } from '@/app/frontend_admin/admin_members/members_plans/config/admin_members_plans.url_config';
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
      data: [{ id: 'plan-1', name: 'Monthly Desk', priceMinor: 350000, durationDays: 30, status: 'ACTIVE', subscribers: 8 }],
    });
    const plans = await fetchAdminPlans();
    expect(ADMIN_MEMBERS_PLANS_API.LIST).toBe('/api/v1/admin/members/plans');
    expect(apiFetch).toHaveBeenCalledWith(`${ADMIN_MEMBERS_PLANS_API.LIST}?limit=100&page=1`);
    expect(plans).toHaveLength(1);
    expect(plans[0]?.name).toBe('Monthly Desk');
    expect(plans[0]?.status).toBe('Active');
    expect(plans[0]?.subscribers).toBe(8);
  });

  it('supports limit parameter and forwards branchApplicability + status updates', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: [{ id: 'plan-2', name: 'JPY Pro', priceMinor: 5000, currency: 'JPY', durationDays: 30, status: 'INACTIVE' }],
    });
    const plans = await fetchAdminPlans({ limit: 100 });
    expect(apiFetch).toHaveBeenCalledWith(`${ADMIN_MEMBERS_PLANS_API.LIST}?limit=100&page=1`);
    expect(plans[0]?.price).toBe(5000);
    expect(plans[0]?.status).toBe('Inactive');

    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-3',
      data: { id: 'plan-2', name: 'JPY Pro', priceMinor: 5000, currency: 'JPY', durationDays: 30, branchApplicability: 'North Wing', status: 'ACTIVE' },
    });
    const updated = await updateAdminPlan('plan-2', { branchApplicability: 'North Wing', status: 'ACTIVE' }, 'idem-u1');
    expect(apiFetch).toHaveBeenCalledWith(ADMIN_MEMBERS_PLANS_API.DETAIL('plan-2'), expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-u1' }));
    expect(updated.branchApplicability).toBe('North Wing');
    expect(updated.status).toBe('Active');
  });

  it('rejects malformed envelopes via Zod schema validation', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(undefined);
    await expect(fetchAdminPlans()).rejects.toThrow();
  });

  it('fetches server plans KPIs with optional branchId and falls back to null on failure (AD-U14-B11)', async () => {
    expect(ADMIN_MEMBERS_PLANS_API.KPIS).toBe('/api/v1/admin/members/plans/kpis');
    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: true,
      data: { totalPlans: 12, activePlans: 9, inactivePlans: 3, totalSubscribers: 245 },
    });
    await expect(fetchAdminPlansKpis('br-1')).resolves.toEqual({
      totalPlans: 12,
      activePlans: 9,
      inactivePlans: 3,
      totalSubscribers: 245,
    });
    expect(apiFetch).toHaveBeenCalledWith(`${ADMIN_MEMBERS_PLANS_API.KPIS}?branchId=br-1`, { method: 'GET' });

    vi.mocked(apiFetch).mockRejectedValueOnce(new Error('404 Not Found'));
    await expect(fetchAdminPlansKpis()).resolves.toBeNull();
  });
});
