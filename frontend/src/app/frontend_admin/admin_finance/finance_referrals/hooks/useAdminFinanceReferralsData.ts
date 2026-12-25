'use client';
// RESPONSIBILITY: Query state and voucher selection for admin_finance/finance_referrals.
// DATA FLOW: AdminFinanceReferralsPage -> useAdminFinanceReferralsData -> admin_finance_referrals.api -> backend.

import { fetchAdminReferrals } from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.api';
import {
  ADMIN_FINANCE_REFERRALS_QUERY_KEYS,
  buildFinanceReferralsScopeKey,
  type AdminFinanceReferralsQueryScope,
} from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.query_keys';
import { useAdminFinanceReferralsDeleteMutation } from '@/app/frontend_admin/admin_finance/finance_referrals/hooks/useAdminFinanceReferralsDeleteMutation';
import { useAdminFinanceReferralsMutations } from '@/app/frontend_admin/admin_finance/finance_referrals/hooks/useAdminFinanceReferralsMutations';
import type {
  AdminFinanceDemoReferrer,
  ReferralPayoutVoucher,
} from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { mapReferrerRow } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsMapper';
import { getCurrentUser } from '@/lib/auth';
import { toast } from '@/lib/toast';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

function buildSessionScope(branchId?: string): AdminFinanceReferralsQueryScope {
  const user = getCurrentUser('admin');
  return {
    branchId: branchId ?? 'all',
    libraryId: user?.libraryId ?? null,
    userId: user?.userId ?? null,
    ...(user?.role ? { role: user.role } : {}),
  };
}

export function useAdminFinanceReferralsData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  dateWindow?: { dateFrom?: string; dateTo?: string },
) {
  const [payoutVouchers, setPayoutVouchers] = useState<ReferralPayoutVoucher[]>([]);
  const [activeVoucher, setActiveVoucher] = useState<ReferralPayoutVoucher | null>(null);
  const scope = buildSessionScope(selectedBranchId);
  const scopeKey = buildFinanceReferralsScopeKey(scope);
  const prevScopeKeyRef = useRef(scopeKey);
  const scopeChanged = prevScopeKeyRef.current !== scopeKey;
  useEffect(() => {
    prevScopeKeyRef.current = scopeKey;
  }, [scopeKey]);
  const queryFilters = useMemo(
    () => ({ dateFrom: dateWindow?.dateFrom, dateTo: dateWindow?.dateTo }),
    [dateWindow?.dateFrom, dateWindow?.dateTo],
  );

  const referralsQuery = useQuery({
    queryKey: ADMIN_FINANCE_REFERRALS_QUERY_KEYS.list(scope, queryFilters),
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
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

  const { isDeleting, handleDeleteReferral } = useAdminFinanceReferralsDeleteMutation(referrerUuidMap);

  const handleViewVoucher = (referrer: AdminFinanceDemoReferrer) => {
    const existing = payoutVouchers.find((v) => v.referrerId === referrer.id) ?? referrer.latestVoucher;
    if (existing) {
      setActiveVoucher(existing);
      return;
    }
    toast.info('No persisted payout voucher record is available for this referral yet.', {
      id: `admin-referral-voucher-unavailable-${referrer.id}`,
    });
  };

  return {
    referrers,
    isLoading: referralsQuery.isPending,
    isError: referralsQuery.isError,
    error: referralsQuery.error,
    isMutating,
    isDeleting,
    refetch: referralsQuery.refetch,
    activeVoucher,
    setActiveVoucher,
    payoutVouchers,
    handleConfirmRedeem,
    handleDeleteReferral,
    handleViewVoucher,
  };
}
