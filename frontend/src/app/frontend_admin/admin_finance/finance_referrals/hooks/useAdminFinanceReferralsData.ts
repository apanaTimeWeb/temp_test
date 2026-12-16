'use client';
// DATA FLOW: AdminFinanceReferralsPage -> useAdminFinanceReferralsData -> admin_finance_referrals.api -> backend.

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  fetchAdminReferrals,
  issueAdminReferralVoucher,
} from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.api';
import { ADMIN_FINANCE_REFERRALS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.query_keys';
import type {
  AdminFinanceDemoReferrer,
  ReferralPayoutVoucher,
} from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import {
  buildReferralPayoutVoucher,
  mapReferrerRow,
} from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsMapper';
import { createIdempotencyKey } from '@/lib/api';

interface RedeemVoucherVars {
  backendId: string;
  body: { amountMinor: number; mode: 'CASH_UPI' | 'FEE_ADJUSTMENT'; utrReference?: string; authorizedBy: string; notes?: string };
  idempotencyKey: string;
  voucher: ReferralPayoutVoucher;
}

export function useAdminFinanceReferralsData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  dateWindow?: { dateFrom?: string; dateTo?: string },
) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');
  const queryClient = useQueryClient();
  const [payoutVouchers, setPayoutVouchers] = useState<ReferralPayoutVoucher[]>([]);
  const [activeVoucher, setActiveVoucher] = useState<ReferralPayoutVoucher | null>(null);
  const redeemKeyRef = useRef<{ signature: string; key: string } | null>(null);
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
    placeholderData: keepPreviousData,
  });

  const { referrers, referrerUuidMap } = useMemo(() => {
    const rows = referralsQuery.data ?? [];
    const uuidMap: Record<number, string> = {};
    const mapped = rows.map((raw, idx) => mapReferrerRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap));
    return { referrers: mapped, referrerUuidMap: uuidMap };
  }, [referralsQuery.data, selectedBranchName]);

  const redeemMutation = useMutation({
    mutationFn: ({ backendId, body, idempotencyKey }: RedeemVoucherVars) =>
      issueAdminReferralVoucher(backendId, body, idempotencyKey),
    onSuccess: (data, variables) => {
      redeemKeyRef.current = null;
      const confirmedVoucher: ReferralPayoutVoucher = {
        ...variables.voucher,
        voucherId: data.id ? String(data.id) : variables.voucher.voucherId,
        amountMinor: data.amountMinor !== undefined ? Number(data.amountMinor) : variables.voucher.amountMinor,
        currency: typeof data.currency === 'string' ? data.currency : variables.voucher.currency,
        disbursedAt: typeof data.issuedAt === 'string' && data.issuedAt ? data.issuedAt.slice(0, 10) : variables.voucher.disbursedAt,
        authorizedBy: typeof data.authorizedBy === 'string' && data.authorizedBy ? data.authorizedBy : variables.voucher.authorizedBy,
      };
      setPayoutVouchers((prev) => [confirmedVoucher, ...prev.filter((v) => v.referrerId !== confirmedVoucher.referrerId)]);
      setActiveVoucher(confirmedVoucher);
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_REFERRALS_QUERY_KEYS.lists(scope) });
      toast.success(t('REDEEM_SUCCESS'), { id: 'admin-referrals-redeem-success' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t('REDEEM_FAILED'), { id: 'admin-referrals-redeem-error' });
    },
  });

  const handleConfirmRedeem = (
    referrerId: number,
    amountMinor: number,
    mode: 'fee_adjustment' | 'cash_upi',
    notes: string,
    voucherMeta?: { subChannel?: string; utrReference?: string; invoiceCreditNote?: string },
  ) => {
    const backendId = referrerUuidMap[referrerId];
    if (!backendId) {
      toast.error(t('REDEEM_ID_MISSING'), { id: 'admin-referrals-redeem-error' });
      return;
    }
    const target = referrers.find((r) => r.id === referrerId);
    const voucher = buildReferralPayoutVoucher({
      voucherId: `PV-REF-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      referrerId,
      target,
      selectedBranchName,
      amountMinor,
      currency: target?.currency,
      mode,
      notes,
      authorizedBy: 'Admin',
      subChannel: voucherMeta?.subChannel,
      utrReference: voucherMeta?.utrReference,
      invoiceCreditNote: voucherMeta?.invoiceCreditNote,
    });
    const normalizedAmount = Math.max(1, Math.round(amountMinor));
    const signature = `${backendId}:${normalizedAmount}:${mode}:${notes}`;
    if (redeemKeyRef.current?.signature !== signature) redeemKeyRef.current = { signature, key: createIdempotencyKey() };

    redeemMutation.mutate({
      backendId,
      body: {
        amountMinor: normalizedAmount,
        mode: mode === 'cash_upi' ? 'CASH_UPI' : 'FEE_ADJUSTMENT',
        ...(voucherMeta?.utrReference ? { utrReference: voucherMeta.utrReference } : {}),
        authorizedBy: 'Admin',
        ...(notes ? { notes } : {}),
      },
      idempotencyKey: redeemKeyRef.current.key,
      voucher,
    });
  };

  const handleViewVoucher = (referrer: AdminFinanceDemoReferrer) => {
    const existing = payoutVouchers.find((v) => v.referrerId === referrer.id) ?? referrer.latestVoucher;
    if (existing) {
      setActiveVoucher(existing);
      return;
    }
    setActiveVoucher(buildReferralPayoutVoucher({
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
    }));
  };

  return {
    referrers,
    isLoading: referralsQuery.isPending,
    isError: referralsQuery.isError,
    isMutating: redeemMutation.isPending,
    refetch: referralsQuery.refetch,
    activeVoucher,
    setActiveVoucher,
    payoutVouchers,
    handleConfirmRedeem,
    handleViewVoucher,
  };
}
