import AdminCouponsPage,{ AdminCouponsDialog as AdminCouponsCreateDialog } from '@/app/frontend_admin/admin_members/members_coupons/components/AdminMembersCouponsPage';
import englishMessages from '@/app/frontend_admin/admin_members/members_coupons/locales/admin_members_coupons_en.json';
import type { AdminCouponsCoupon } from '@/app/frontend_admin/admin_members/members_coupons/schemas/AdminMembersCouponsSchema';
import type { DataGridCellParams,DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { QueryClient,QueryClientProvider } from '@tanstack/react-query';
import { fireEvent,render,screen,waitFor,within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach,beforeEach,describe,expect,it,vi } from 'vitest';

const { toastInfoMock, toastSuccessMock, couponsState, fetchCouponsMock, createCouponMock, deleteCouponMock } = vi.hoisted(() => {
  const initial: AdminCouponsCoupon[] = [
    {
      id: 'COUPON-DEMO-001',
      code: 'DEMO10',
      discount: 10,
      type: 'Percent',
      currencyCode: 'INR',
      amountUnit: 'major',
      usedCount: 0,
      maxUses: 10,
      expiry: '2027-10-13',
      branchApplicability: 'All Branches',
      status: 'Active',
    },
  ];
  return {
    toastInfoMock: vi.fn(),
    toastSuccessMock: vi.fn(),
    couponsState: { items: [...initial], initial },
    fetchCouponsMock: vi.fn(async () => [...couponsState.items]),
    createCouponMock: vi.fn(async (payload: { code: string; discountType: string; discountValue: number; maxUses: number; validUntil: string; branchApplicability?: string }) => {
      const created: AdminCouponsCoupon = {
        id: `COUPON-${Date.now()}`,
        code: payload.code,
        discount: payload.discountValue,
        type: payload.discountType === 'PERCENT' ? 'Percent' : 'Flat',
        currencyCode: 'INR',
        amountUnit: 'major',
        usedCount: 0,
        maxUses: payload.maxUses,
        expiry: payload.validUntil,
        branchApplicability: payload.branchApplicability ?? 'All Branches',
        status: 'Active',
      };
      couponsState.items = [created, ...couponsState.items];
      return created;
    }),
    deleteCouponMock: vi.fn(async (id: string) => {
      couponsState.items = couponsState.items.filter((item) => item.id !== id);
    }),
  };
});

vi.mock('@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons_api', () => ({
  fetchAdminCoupons: fetchCouponsMock,
  fetchAdminCouponsKpis: vi.fn().mockResolvedValue(null),
  createAdminCoupon: createCouponMock,
  updateAdminCoupon: vi.fn(),
  deleteAdminCoupon: deleteCouponMock,
}));

vi.mock('sonner', () => {
  const toast = { info: toastInfoMock, success: toastSuccessMock, error: vi.fn() };
  return {
    default: toast,
    toast,
    Toaster: () => null,
  };
});

vi.mock('@/app/frontend_admin/admin_members/members_coupons/components/AdminMembersCouponsOverviewSection', () => ({
  default: ({ coupons, columns, onCreateCoupon, onValidateDraft }: { coupons: AdminCouponsCoupon[]; columns: readonly DataGridColumn<AdminCouponsCoupon>[]; onCreateCoupon?: () => void; onValidateDraft?: () => void }) => {
    const actionColumn = columns.find((column) => column.headerName === 'ACTIONS');
    return (
      <section aria-label="Coupon list">
        <button type="button" onClick={onCreateCoupon}>Create Coupon</button>
        <button type="button" onClick={onValidateDraft}>Validate Draft</button>
        <ul>
          {coupons.map((coupon) => (
            <li key={coupon.id}>
              <span>{coupon.code}</span>
              {actionColumn?.cellRenderer?.({ value: undefined, data: coupon } as DataGridCellParams<AdminCouponsCoupon>)}
            </li>
          ))}
        </ul>
        {coupons.length === 0 ? <p>No coupons found</p> : null}
      </section>
    );
  },
}));

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={englishMessages}>
        <AdminCouponsPage />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
  return { ...view, queryClient };
}

function renderDialog(onOpenChange = vi.fn(), intent: 'draft' | 'create' = 'draft', onCreateDemoCoupon = vi.fn()) {
  return render(
    <NextIntlClientProvider locale="en" messages={englishMessages}>
      <AdminCouponsCreateDialog open intent={intent} onOpenChange={onOpenChange} onCreateDemoCoupon={onCreateDemoCoupon} />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  couponsState.items = [...couponsState.initial];
  vi.clearAllMocks();
  toastInfoMock.mockClear();
  toastSuccessMock.mockClear();
});
afterEach(() => {
  vi.clearAllMocks();
});

describe('AdminCouponsPage live mutations', () => {
  it('creates a coupon and shows it in the same list after form submission', async () => {
    const { unmount, queryClient } = renderPage();
    try {
      await screen.findByText('DEMO10');
      fireEvent.click(screen.getByRole('button', { name: 'Create Coupon' }));
      const dialog = await screen.findByRole('dialog');
      fireEvent.change(within(dialog).getByLabelText('Coupon Code'), { target: { value: ' save20 ' } });
      fireEvent.change(within(dialog).getByLabelText('Discount Value'), { target: { value: '20' } });
      fireEvent.change(within(dialog).getByLabelText('Maximum Uses'), { target: { value: '12' } });
      fireEvent.change(within(dialog).getByLabelText('Expiry Date'), { target: { value: '2027-12-31' } });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Create Coupon' }));

      expect(await screen.findByText('SAVE20')).toBeTruthy();
      expect(screen.getByText('DEMO10')).toBeTruthy();
      expect(createCouponMock).toHaveBeenCalledTimes(1);
      expect(toastSuccessMock).toHaveBeenCalledWith('Coupon SAVE20 created successfully.', { id: 'admin-coupons-created' });
    } finally {
      unmount();
      queryClient.clear();
    }
  });

  it('removes the selected coupon from the list after confirmation action', async () => {
    const { unmount, queryClient } = renderPage();
    try {
      await screen.findByText('DEMO10');
      fireEvent.click(screen.getByRole('button', { name: 'Delete coupon DEMO10' }));
      const confirmDialog = await screen.findByRole('dialog');
      expect(screen.getByText('DEMO10')).toBeTruthy();
      fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Delete Coupon' }));
      await waitFor(() => expect(screen.queryByText('DEMO10')).toBeNull());
      expect(deleteCouponMock).toHaveBeenCalledWith('COUPON-DEMO-001', expect.any(String));
      expect(toastSuccessMock).toHaveBeenCalledWith('Coupon DEMO10 deleted successfully.', { id: 'admin-coupons-deleted' });
    } finally {
      unmount();
      queryClient.clear();
    }
  });

  it('keeps the coupon when the delete confirmation is cancelled', async () => {
    const { unmount, queryClient } = renderPage();
    try {
      await screen.findByText('DEMO10');
      fireEvent.click(screen.getByRole('button', { name: 'Delete coupon DEMO10' }));
      const confirmDialog = await screen.findByRole('dialog');
      fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(screen.getByText('DEMO10')).toBeTruthy();
      expect(deleteCouponMock).not.toHaveBeenCalled();
    } finally {
      unmount();
      queryClient.clear();
    }
  });
});

describe('AdminCouponsCreateDialog validation and non-persistence', () => {
  it('shows accessible validation errors and does not treat invalid draft as saved', async () => {
    toastInfoMock.mockClear();
    renderDialog();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Validate Draft' }));

    expect(await screen.findByText('Coupon code is required.')).toBeTruthy();
    expect(screen.getByText('Discount must be greater than zero.')).toBeTruthy();
    expect(screen.getByText('Maximum uses must be a positive whole number.')).toBeTruthy();
    expect(screen.getByText('Expiry date is required.')).toBeTruthy();
    expect(toastInfoMock).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog').getAttribute('aria-modal')).toBe('true');
  });

  it('validates a correct draft but reports that no coupon was persisted', async () => {
    toastInfoMock.mockClear();
    renderDialog();
    fireEvent.change(screen.getByLabelText('Coupon Code'), { target: { value: ' SAVE10 ' } });
    fireEvent.change(screen.getByLabelText('Discount Value'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Maximum Uses'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Expiry Date'), { target: { value: '2027-01-01' } });
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Validate Draft' }));

    await waitFor(() => expect(toastInfoMock).toHaveBeenCalledWith('Draft validation passed. No coupon was created or saved.', { id: 'admin-coupons-validate-draft' }));
  });

  it('submits validated values to the mutation owner in create intent', async () => {
    const onCreateDemoCoupon = vi.fn();
    const onOpenChange = vi.fn();
    renderDialog(onOpenChange, 'create', onCreateDemoCoupon);
    fireEvent.change(screen.getByLabelText('Coupon Code'), { target: { value: 'SAVE20' } });
    fireEvent.change(screen.getByLabelText('Discount Value'), { target: { value: '20' } });
    fireEvent.change(screen.getByLabelText('Maximum Uses'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('Expiry Date'), { target: { value: '2027-12-31' } });
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create Coupon' }));

    await waitFor(() => expect(onCreateDemoCoupon).toHaveBeenCalledWith(expect.objectContaining({
      code: 'SAVE20', discount: 20, type: 'Flat', maxUses: 12, expiry: '2027-12-31',
    })));
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
