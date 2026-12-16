import { useAdminCouponsListQuery } from '@/app/frontend_admin/admin_members/members_coupons/hooks/useAdminMembersCouponsPageHooks';
import { QueryClient,QueryClientProvider } from '@tanstack/react-query';
import { renderHook,waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach,beforeEach,describe,expect,it,vi } from 'vitest';

const { fetchAdminCouponsMock } = vi.hoisted(() => ({
  fetchAdminCouponsMock: vi.fn(),
}));
vi.mock('@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons_api', () => ({
  fetchAdminCoupons: fetchAdminCouponsMock,
  createAdminCoupon: vi.fn(),
  updateAdminCoupon: vi.fn(),
  deleteAdminCoupon: vi.fn(),
}));

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
}

beforeEach(() => {
  fetchAdminCouponsMock.mockReset();
});
afterEach(() => vi.clearAllMocks());

describe('useAdminCouponsListQuery', () => {
  it('loads live data only through the guarded module API adapter', async () => {
    fetchAdminCouponsMock.mockResolvedValue([]);
    const { client, wrapper } = createWrapper();
    const { result, unmount } = renderHook(() => useAdminCouponsListQuery(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
    expect(fetchAdminCouponsMock).toHaveBeenCalledTimes(1);
    expect(client.getQueryCache().getAll()[0]?.queryKey).toEqual([
      'admin_coupons',
      'list',
      { libraryId: null, branchId: 'all' },
      { mode: 'live' },
    ]);
    unmount();
    client.clear();
  });
});
