import { fetchAdminCoupons, fetchAdminCouponsKpis, mapAdminCouponsApiRecords, resolveAdminCouponsStatus } from '@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons_api';
import AdminCouponsOverviewSection from '@/app/frontend_admin/admin_members/members_coupons/components/AdminMembersCouponsOverviewSection';
import { ADMIN_MEMBERS_COUPONS_API } from '@/app/frontend_admin/admin_members/members_coupons/config/admin_members_coupons.url_config';
import type { AdminCouponsCoupon } from '@/app/frontend_admin/admin_members/members_coupons/schemas/AdminMembersCouponsSchema';
import { AdminCouponsApiRecordSchema } from '@/app/frontend_admin/admin_members/members_coupons/schemas/AdminMembersCouponsSchema';
import { formatAdminCouponsDiscount } from '@/app/frontend_admin/admin_members/members_coupons/utils/adminMembersCouponsCsvExcel';
import type { DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { apiFetch } from '@/lib/api';
import { fireEvent,render,screen } from '@testing-library/react';
import { afterEach,describe,expect,it,vi } from 'vitest';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn(), createIdempotencyKey: vi.fn(() => 'idem-test') }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => '/admin/admin_members/members_coupons',
  useSearchParams: () => new URLSearchParams(),
}));

const EMPTY_COLUMNS: readonly DataGridColumn<AdminCouponsCoupon>[] = [];

afterEach(() => vi.clearAllMocks());

describe('fetchAdminCoupons API contract boundary', () => {
  it('calls the configured coupons endpoint and validates records', async () => {
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: [{ id: 'c-1', code: 'SAVE10', discountType: 'PERCENT', discountValue: 10, status: 'ACTIVE' }],
    });
    const coupons = await fetchAdminCoupons();
    expect(ADMIN_MEMBERS_COUPONS_API.LIST).toBe('/api/v1/admin/members/coupons');
    expect(apiFetch).toHaveBeenCalledWith(`${ADMIN_MEMBERS_COUPONS_API.LIST}?limit=100&page=1`);
    expect(coupons).toHaveLength(1);
    expect(coupons[0]?.code).toBe('SAVE10');
  });

  it('rejects malformed envelopes via Zod schema validation', async () => {
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce(undefined);
    await expect(fetchAdminCoupons()).rejects.toThrow();
  });

  it('maps only known coupon lifecycle states and keeps unknown values fail-closed', () => {
    expect(resolveAdminCouponsStatus('active', undefined)).toBe('Active');
    expect(resolveAdminCouponsStatus('EXHAUSTED', true)).toBe('Exhausted');
    expect(resolveAdminCouponsStatus('expired', true)).toBe('Expired');
    expect(resolveAdminCouponsStatus('DISABLED', false)).toBe('Disabled');
    expect(resolveAdminCouponsStatus(undefined, undefined)).toBe('Unknown');
    expect(resolveAdminCouponsStatus('future-state', undefined)).toBe('Unknown');
    expect(resolveAdminCouponsStatus('future-state', true)).toBe('Unknown');
    expect(resolveAdminCouponsStatus('future-state', false)).toBe('Unknown');
    expect(resolveAdminCouponsStatus(undefined, true)).toBe('Unknown');
    expect(resolveAdminCouponsStatus(undefined, false)).toBe('Unknown');
  });

  it('hydrates FLAT coupon currencyCode and major amountUnit from backend records and passes limit query option', async () => {
    const mapped = mapAdminCouponsApiRecords([
      { id: 'c-2', code: 'FLAT500', discountType: 'FLAT', discountValue: 500, currency: 'INR', status: 'DISABLED' },
    ]);
    expect(mapped[0]?.currencyCode).toBe('INR');
    expect(mapped[0]?.amountUnit).toBe('major');
    expect(mapped[0]?.status).toBe('Disabled');
    expect(formatAdminCouponsDiscount(mapped[0]!, 'en', 'OFF')).toContain('500');

    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: [{ id: 'c-2', code: 'FLAT500', discountType: 'FLAT', discountValue: 500, currencyCode: 'INR', amountUnit: 'major', status: 'ACTIVE' }],
    });
    await fetchAdminCoupons({ limit: 100 });
    expect(apiFetch).toHaveBeenCalledWith(`${ADMIN_MEMBERS_COUPONS_API.LIST}?limit=100&page=1`);
  });
});

describe('coupon API discount/date validation', () => {
  const base = { id: 'c1', code: 'TEST', discountType: 'percentage', discountValue: 100 };
  it('rejects percentages above 100 and malformed expiry dates', () => {
    expect(AdminCouponsApiRecordSchema.safeParse({ ...base, discountValue: 100 }).success).toBe(true);
    expect(AdminCouponsApiRecordSchema.safeParse({ ...base, discountValue: 100.01 }).success).toBe(false);
    expect(AdminCouponsApiRecordSchema.safeParse({ ...base, discountValue: 0 }).success).toBe(false);
    expect(AdminCouponsApiRecordSchema.safeParse({ ...base, discountValue: -1 }).success).toBe(false);
    expect(AdminCouponsApiRecordSchema.safeParse({ ...base, validUntil: '2026-02-30' }).success).toBe(false);
    expect(AdminCouponsApiRecordSchema.safeParse({ ...base, validUntil: '2024-02-29' }).success).toBe(true);
  });
});


describe('AdminCouponsOverviewSection result states', () => {
  it('shows an error with a working retry action instead of an empty state', () => {
    const onRetry = vi.fn();
    render(<AdminCouponsOverviewSection onCreateCoupon={vi.fn()} onValidateDraft={vi.fn()} coupons={[]} columns={EMPTY_COLUMNS} isError isPending={false} onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('LOAD_ERROR')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'RETRY' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the module empty state only after loading finishes without an error', () => {
    render(<AdminCouponsOverviewSection onCreateCoupon={vi.fn()} onValidateDraft={vi.fn()} coupons={[]} columns={EMPTY_COLUMNS} isError={false} isPending={false} onRetry={vi.fn()} />);

    expect(screen.getByText('EMPTY_TITLE')).toBeTruthy();
    expect(screen.getByText('EMPTY_DESCRIPTION')).toBeTruthy();
  });

  it('fetches server coupon KPIs with fallback to null and prefers them in overview cards (AD-U15-B08)', async () => {
    expect(ADMIN_MEMBERS_COUPONS_API.KPIS).toBe('/api/v1/admin/members/coupons/kpis');
    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockResolvedValueOnce({
      success: true,
      data: { total: 20, active: 11, expired: 4, disabled: 3, exhausted: 2, totalUsed: 187 },
    });
    const kpis = await fetchAdminCouponsKpis('br-9');
    expect(kpis).toEqual({ total: 20, active: 11, expired: 4, disabled: 3, exhausted: 2, totalUsed: 187 });
    expect(apiFetch).toHaveBeenCalledWith(`${ADMIN_MEMBERS_COUPONS_API.KPIS}?branchId=br-9`, { method: 'GET' });

    render(<AdminCouponsOverviewSection onCreateCoupon={vi.fn()} onValidateDraft={vi.fn()} coupons={[]} columns={EMPTY_COLUMNS} isError={false} isPending={false} onRetry={vi.fn()} kpis={kpis} />);
    expect(screen.getByText('20')).toBeTruthy();
    expect(screen.getByText('11')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('187')).toBeTruthy();
    expect(screen.getByText('3 Disabled · 2 Exhausted')).toBeTruthy();

    vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>).mockRejectedValueOnce(new Error('404'));
    await expect(fetchAdminCouponsKpis()).resolves.toBeNull();
  });
});
