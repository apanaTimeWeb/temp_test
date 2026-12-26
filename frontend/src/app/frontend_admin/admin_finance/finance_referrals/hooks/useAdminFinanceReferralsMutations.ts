'use client';
// RESPONSIBILITY: TanStack Query mutation and idempotent intent key handling for referral voucher redemption.

import { issueAdminReferralVoucher } from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.api';
import {
  ADMIN_FINANCE_REFERRALS_QUERY_KEYS,
  type AdminFinanceReferralsQueryScope,
} from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.query_keys';
import type {
  AdminFinanceDemoReferrer,
  ReferralPayoutVoucher,
} from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { buildReferralPayoutVoucher } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsMapper';
import { resolveAdminFinanceReferralsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/resolveAdminFinanceReferralsErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

interface RedeemVoucherVars {
  backendId: string;
  body: {
    amountMinor: number;
    mode: 'CASH_UPI' | 'FEE_ADJUSTMENT';
    utrReference?: string;
    studentUpi?: string;
    subChannel?: string;
    invoiceCreditNote?: string;
    notes?: string;
  };
  idempotencyKey: string;
  voucher: ReferralPayoutVoucher;
}

interface UseAdminFinanceReferralsMutationsParams {
  scope: AdminFinanceReferralsQueryScope;
  referrers: readonly AdminFinanceDemoReferrer[];
  referrerUuidMap: Readonly<Record<number, string>>;
  selectedBranchName?: string;
  onVoucherConfirmed: (voucher: ReferralPayoutVoucher) => void;
}

export function useAdminFinanceReferralsMutations({
  scope,
  referrers,
  referrerUuidMap,
  selectedBranchName,
  onVoucherConfirmed,
}: UseAdminFinanceReferralsMutationsParams) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');
  const queryClient = useQueryClient();
  const redeemKeyRef = useRef<{ signature: string; key: string } | null>(null);

  const redeemMutation = useMutation({
    mutationFn: ({ backendId, body, idempotencyKey }: RedeemVoucherVars) =>
      issueAdminReferralVoucher(backendId, body, idempotencyKey),
    onSuccess: (data, variables) => {
      redeemKeyRef.current = null;
      const pick = (v: unknown, fb?: string) => (typeof v === 'string' && v.trim() ? v.trim() : fb);
      const confirmedVoucher: ReferralPayoutVoucher = {
        ...variables.voucher,
        voucherId: data.id ? String(data.id) : variables.voucher.voucherId,
        amountMinor: data.amountMinor !== undefined ? Number(data.amountMinor) : variables.voucher.amountMinor,
        currency: typeof data.currency === 'string' ? data.currency : variables.voucher.currency,
        disbursedAt: typeof data.issuedAt === 'string' && data.issuedAt ? data.issuedAt.slice(0, 10) : variables.voucher.disbursedAt,
        authorizedBy: pick(data.authorizedBy, variables.voucher.authorizedBy) ?? '—',
        studentUpi: pick(data.studentUpi, variables.voucher.studentUpi),
        subChannel: pick(data.subChannel, variables.voucher.subChannel),
        invoiceCreditNote: pick(data.invoiceCreditNote, variables.voucher.invoiceCreditNote),
      };
      onVoucherConfirmed(confirmedVoucher);
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_REFERRALS_QUERY_KEYS.lists(scope) });
      toast.success(t('REDEEM_SUCCESS'), { id: 'admin-referrals-redeem-success' });
    },
    onError: (err) => {
      toast.error(
        resolveAdminFinanceReferralsErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('REDEEM_FAILED') }),
        { id: 'admin-referrals-redeem-error' },
      );
    },
  });

  const handleConfirmRedeem = (
    referrerId: number,
    amountMinor: number,
    mode: 'fee_adjustment' | 'cash_upi',
    notes: string,
    voucherMeta?: { subChannel?: string; utrReference?: string; studentUpi?: string; invoiceCreditNote?: string },
  ) => {
    if (redeemMutation.isPending) return;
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
      authorizedBy: '—',
      subChannel: voucherMeta?.subChannel,
      utrReference: voucherMeta?.utrReference,
      studentUpi: voucherMeta?.studentUpi,
      invoiceCreditNote: voucherMeta?.invoiceCreditNote,
    });
    const normalizedAmount = Math.max(1, Math.round(amountMinor));
    const body: RedeemVoucherVars['body'] = {
      amountMinor: normalizedAmount,
      mode: mode === 'cash_upi' ? 'CASH_UPI' : 'FEE_ADJUSTMENT',
      ...(voucherMeta?.utrReference ? { utrReference: voucherMeta.utrReference } : {}),
      ...(voucherMeta?.studentUpi ? { studentUpi: voucherMeta.studentUpi } : {}),
      ...(voucherMeta?.subChannel ? { subChannel: voucherMeta.subChannel } : {}),
      ...(voucherMeta?.invoiceCreditNote ? { invoiceCreditNote: voucherMeta.invoiceCreditNote } : {}),
      ...(notes ? { notes } : {}),
    };
    const signature = JSON.stringify({ backendId, body });
    if (redeemKeyRef.current?.signature !== signature) {
      redeemKeyRef.current = { signature, key: createIdempotencyKey() };
    }

    redeemMutation.mutate({
      backendId,
      body,
      idempotencyKey: redeemKeyRef.current.key,
      voucher,
    });
  };

  return {
    isMutating: redeemMutation.isPending,
    handleConfirmRedeem,
  };
}
