import { AdminFinanceReferralsDeleteModal } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsDeleteModal';
import { AdminFinanceReferralsTable } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsTable';
import * as urlConfig from '@/app/frontend_admin/admin_finance/finance_referrals/config/admin_finance_referrals.url_config';
import en from '@/app/frontend_admin/admin_finance/finance_referrals/locales/admin_finance_referrals_en.json';
import hi from '@/app/frontend_admin/admin_finance/finance_referrals/locales/admin_finance_referrals_hi.json';
import type { AdminFinanceDemoReferrer } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

const unredeemedReferrer: AdminFinanceDemoReferrer = {
  id: 11,
  name: 'Asha Verma',
  smartId: 'SL-11',
  referredNames: ['Rohan'],
  bonusEarned: 25000,
  redeemed: 0,
  balance: 25000,
  currency: 'INR',
};

const redeemedReferrer: AdminFinanceDemoReferrer = {
  ...unredeemedReferrer,
  id: 12,
  name: 'Karan Singh',
  redeemed: 10000,
  balance: 15000,
};

describe('AD-U22-B17 finance_referrals delete & reversal controls', () => {
  it('exposes DELETE endpoint builder in url_config', () => {
    expect(urlConfig.ADMIN_FINANCE_REFERRALS_API.DELETE('ref/1')).toBe(
      '/api/v1/admin/finance/referrals/ref%2F1',
    );
  });

  it('shows Delete button only for unredeemed referral rows (redeemed === 0)', () => {
    const onDelete = vi.fn();
    render(
      <AdminFinanceReferralsTable
        paginatedReferrers={[unredeemedReferrer, redeemedReferrer]}
        filteredCount={2}
        page={0}
        pageSize={10}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        isLoading={false}
        sortField={null}
        sortDirection="asc"
        onToggleSort={vi.fn()}
        expandedId={null}
        onToggleExpand={vi.fn()}
        onDelete={onDelete}
      />,
    );

    const deleteBtn = screen.getByTestId('admin_finance-referral-delete-11');
    expect(deleteBtn).toBeTruthy();
    expect(screen.queryByTestId('admin_finance-referral-delete-12')).toBeNull();
    expect(screen.queryByTestId('admin_finance-referral-m-delete-12')).toBeNull();

    fireEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledWith(unredeemedReferrer);
  });

  it('Cancel leaves DB untouched, Confirm closes strictly on success', async () => {
    const onCancel = vi.fn();
    const onConfirmFail = vi.fn(async () => false);
    const { rerender } = render(
      <AdminFinanceReferralsDeleteModal
        referrer={unredeemedReferrer}
        onCancel={onCancel}
        onConfirm={onConfirmFail}
      />,
    );

    fireEvent.click(screen.getByTestId('admin_finance-referral-delete-cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirmFail).not.toHaveBeenCalled();

    onCancel.mockClear();
    fireEvent.click(screen.getByTestId('admin_finance-referral-delete-confirm'));
    await waitFor(() => expect(onConfirmFail).toHaveBeenCalledWith(unredeemedReferrer));
    expect(onCancel).not.toHaveBeenCalled();

    const onConfirmOk = vi.fn(async () => true);
    rerender(
      <AdminFinanceReferralsDeleteModal
        referrer={unredeemedReferrer}
        onCancel={onCancel}
        onConfirm={onConfirmOk}
      />,
    );
    fireEvent.click(screen.getByTestId('admin_finance-referral-delete-confirm'));
    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
  });

  it('maintains EN/HI locale parity for referral delete keys', () => {
    const keys = [
      'DELETE_BTN',
      'DELETE_TITLE',
      'DELETE_DESC',
      'DELETE_CONFIRM_BTN',
      'DELETING_BTN',
      'DELETE_SUCCESS',
      'DELETE_FAILED',
      'DELETE_REDEEMED_BLOCKED',
    ] as const;
    for (const k of keys) {
      expect(en.ADMIN_FINANCE_REFERRALS[k]).toBeTruthy();
      expect(hi.ADMIN_FINANCE_REFERRALS[k]).toBeTruthy();
    }
  });
});
