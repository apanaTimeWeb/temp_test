'use client';
// RESPONSIBILITY: Query state and voucher selection for admin_finance/finance_referrals.
// DATA FLOW: AdminFinanceReferralsPage -> useAdminFinanceReferralsData -> admin_finance_referrals.api -> backend.

import { fetchAdminReferrals } from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.api';
import { ADMIN_FINANCE_REFERRALS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.query_keys';
import { useAdminFinanceReferralsMutations } from '@/app/frontend_admin/admin_finance/finance_referrals/hooks/useAdminFinanceReferralsMutations';
import type {
  AdminFinanceDemoReferrer,
  ReferralPayoutVoucher,
} from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import {
  buildReferralPayoutVoucher,
  mapReferrerRow,
} from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsMapper';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

export function useAdminFinanceReferralsData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  dateWindow?: { dateFrom?: string; dateTo?: string },
) {
  const [payoutVouchers, setPayoutVouchers] = useState<ReferralPayoutVoucher[]>([]);
  const [activeVoucher, setActiveVoucher] = useState<ReferralPayoutVoucher | null>(null);
  const scope = useMemo(() => ({ branchId: selectedBranchId ?? 'all' }), [selectedBranchId]);
  const queryFilters = useMemo(
    () => ({ dateFrom: dateWindow?.dateFrom, dateTo: dateWindow?.dateTo }),
    [dateWindow?.dateFrom, dateWindow?.dateTo],
  );

  const referralsQuery = useQuery({
    queryKey: ADMIN_FINANCE_REFERRALS_QUERY_KEYS.list(scope, queryFilters),
    queryFn: () =>
      fetchAdminReferrals({
        branchId: selectedBranchId,
        dateFrom: dateWindow?.dateFrom,
        dateTo: dateWindow?.dateTo,
      }),
  });

  const { referrers, referrerUuidMap } = useMemo(() => {
    const rows = referralsQuery.data ?? [];
    const uuidMap: Record<number, string> = {};
    const mapped = rows.map((raw, idx) =>
      mapReferrerRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap),
    );
    return { referrers: mapped, referrerUuidMap: uuidMap };
  }, [referralsQuery.data, selectedBranchName]);

  const handleVoucherConfirmed = useCallback((confirmedVoucher: ReferralPayoutVoucher) => {
    setPayoutVouchers((prev) => [
      confirmedVoucher,
      ...prev.filter((v) => v.referrerId !== confirmedVoucher.referrerId),
    ]);
    setActiveVoucher(confirmedVoucher);
  }, []);

  const { isMutating, handleConfirmRedeem } = useAdminFinanceReferralsMutations({
    scope,
    referrers,
    referrerUuidMap,
    selectedBranchName,
    onVoucherConfirmed: handleVoucherConfirmed,
  });

  const handleViewVoucher = (referrer: AdminFinanceDemoReferrer) => {
    const existing = payoutVouchers.find((v) => v.referrerId === referrer.id) ?? referrer.latestVoucher;
    if (existing) {
      setActiveVoucher(existing);
      return;
    }
    setActiveVoucher(
      buildReferralPayoutVoucher({
        voucherId: `PV-REF-${new Date().getFullYear()}-${referrer.id}`,
        referrerId: referrer.id,
        target: referrer,
        selectedBranchName,
        amountMinor: referrer.redeemed > 0 ? referrer.redeemed : 0,
        currency: referrer.currency,
        mode: 'fee_adjustment',
        subChannel: 'Fee Credit Note',
        authorizedBy: 'Admin',
        notes: '',
      }),
    );
  };

  return {
    referrers,
    isLoading: referralsQuery.isPending,
    isError: referralsQuery.isError,
    isMutating,
    refetch: referralsQuery.refetch,
    activeVoucher,
    setActiveVoucher,
    payoutVouchers,
    handleConfirmRedeem,
    handleViewVoucher,
  };
}
