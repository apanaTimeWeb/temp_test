'use client';
// DATA FLOW: AdminFinanceReferralsPage -> useAdminFinanceReferralsData -> admin_finance_referrals.api -> backend.

import {
  fetchAdminReferrals,
  issueAdminReferralVoucher,
} from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.api';
import type {
  AdminFinanceDemoReferrer,
  ReferralPayoutVoucher,
} from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { mapReferrerRow } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsMapper';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useAdminFinanceReferralsData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined
) {
  const [referrers, setReferrers] = useState<AdminFinanceDemoReferrer[]>([]);
  const [referrerUuidMap, setReferrerUuidMap] = useState<Record<number, string>>({});
  const [payoutVouchers, setPayoutVouchers] = useState<ReferralPayoutVoucher[]>([]);
  const [activeVoucher, setActiveVoucher] = useState<ReferralPayoutVoucher | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Effect contract: fetch live referral accounts on branch change; cleanup prevents stale state updates.
  useEffect(() => {
    let active = true;
    void fetchAdminReferrals(selectedBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load referrals.', { id: 'admin-referrals-load-error' });
          setReferrers([]);
          setIsLoading(false);
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? ((res.data as { items: unknown[] }).items)
            : [];
        const uuidMap: Record<number, string> = {};
        const mapped = rows.map((raw, idx) => mapReferrerRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap));
        setReferrerUuidMap(uuidMap);
        setReferrers(mapped);
        setIsLoading(false);
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load referrals.', { id: 'admin-referrals-load-error' });
          setReferrers([]);
          setIsLoading(false);
        }
      });
    return () => { active = false; };
  }, [selectedBranchName, selectedBranchId]);

  const handleConfirmRedeem = (
    referrerId: number,
    amountMinor: number,
    mode: 'fee_adjustment' | 'cash_upi',
    notes: string,
    voucherMeta?: { subChannel?: string; utrReference?: string; invoiceCreditNote?: string }
  ) => {
    const target = referrers.find((r) => r.id === referrerId);
    const newVoucher: ReferralPayoutVoucher = {
      voucherId: `PV-REF-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      referrerId,
      studentName: target?.name ?? 'Student',
      smartId: target?.smartId ?? 'SL-000',
      branch: target?.branch ?? selectedBranchName ?? 'Main Branch',
      amountMinor,
      mode,
      subChannel: voucherMeta?.subChannel,
      utrReference: voucherMeta?.utrReference,
      invoiceCreditNote: voucherMeta?.invoiceCreditNote,
      disbursedAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      authorizedBy: 'Smart Library Treasury & Accounts',
      notes,
    };

    const backendId = referrerUuidMap[referrerId];
    if (!backendId) { toast.error('Unable to resolve referral account ID.', { id: 'admin-referrals-redeem-error' }); return; }
    void issueAdminReferralVoucher(backendId, {
      amountMinor: Math.max(1, Math.round(amountMinor)),
      mode: mode === 'cash_upi' ? 'CASH_UPI' : 'FEE_ADJUSTMENT',
      ...(voucherMeta?.utrReference ? { utrReference: voucherMeta.utrReference } : {}),
      authorizedBy: 'Admin',
      ...(notes ? { notes } : {}),
    })
      .then((res) => {
        if (!res.success) { toast.error(res.message || 'Failed to issue referral voucher', { id: 'admin-referrals-redeem-error' }); return; }
        setPayoutVouchers((prev) => [newVoucher, ...prev]);
        setActiveVoucher(newVoucher);
        setReferrers((prev) =>
          prev.map((r) => (r.id === referrerId ? { ...r, redeemed: r.redeemed + amountMinor, balance: Math.max(0, r.balance - amountMinor) } : r))
        );
        toast.success('Referral payout voucher issued.', { id: 'admin-referrals-redeem-success' });
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to issue referral voucher', { id: 'admin-referrals-redeem-error' }));
  };

  const handleViewVoucher = (referrer: AdminFinanceDemoReferrer) => {
    const existing = payoutVouchers.find((v) => v.referrerId === referrer.id);
    if (existing) { setActiveVoucher(existing); return; }
    setActiveVoucher({
      voucherId: `PV-REF-${new Date().getFullYear()}-${1000 + referrer.id}`,
      referrerId: referrer.id,
      studentName: referrer.name,
      smartId: referrer.smartId,
      branch: referrer.branch ?? selectedBranchName ?? 'Downtown Central',
      amountMinor: referrer.redeemed > 0 ? referrer.redeemed : 50000,
      mode: 'fee_adjustment',
      subChannel: 'Fee Credit Note',
      invoiceCreditNote: `CR-REF-${new Date().getFullYear()}-${2000 + referrer.id}`,
      disbursedAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      authorizedBy: 'Smart Library Accounts',
      notes: 'Historical referral reward bonus clearance adjusted against library subscription ledger',
    });
  };

  return { referrers, isLoading, activeVoucher, setActiveVoucher, handleConfirmRedeem, handleViewVoucher };
}
