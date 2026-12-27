'use client';
// RESPONSIBILITY: Manage coupon application, recalculation, and feedback state for fee collection.

import type { CollectFeeValidatedCoupon } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeData';
import type { ManagerFinanceCollectFeeContractStatus } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeComponentTypes';
import { formatCollectFeeInr } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeUtilities';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { toast } from '@/lib/toast';

interface UseCollectFeeCouponOptions {
  amount: string;
  couponCode: string;
  selectedStudentId?: string;
  toMinorUnits: (major: number) => number;
  setCouponCode: (code: string) => void;
  validateCoupon: (
    code: string,
    memberId?: string,
    amountMinor?: number,
  ) => Promise<{ ok: true; coupon: CollectFeeValidatedCoupon } | { ok: false; message: string }>;
}

export function useManagerFinanceCollectFeeCoupon({
  amount,
  couponCode,
  selectedStudentId,
  toMinorUnits,
  setCouponCode,
  validateCoupon,
}: UseCollectFeeCouponOptions) {
  const tManagerUi = useTranslations('manager.manager_collect_fee.ui');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponStatus, setCouponStatus] = useState<ManagerFinanceCollectFeeContractStatus>('idle');
  const [appliedCoupon, setAppliedCoupon] = useState<CollectFeeValidatedCoupon | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  const clearCoupon = useCallback(() => {
    setAppliedCoupon(null);
    setCouponDiscount(0);
    setCouponStatus('idle');
    setCouponFeedback(null);
  }, []);

  useEffect(() => {
    if (!appliedCoupon) return;
    const baseRupees = Math.max(0, Number(amount) || 0);
    const [bw, bf = '00'] = baseRupees.toFixed(2).split('.');
    const basePaise = BigInt(bw) * 100n + BigInt(bf.padEnd(2, '0'));
    const [pw, pf = '00'] = Math.max(0, appliedCoupon.discountValue).toFixed(2).split('.');
    const pctBasis = BigInt(pw) * 100n + BigInt(pf.padEnd(2, '0'));
    const discountMinor = appliedCoupon.discountType === 'FLAT'
      ? Math.min(Number(basePaise) > 0 ? Number(basePaise) : appliedCoupon.discountMinor, appliedCoupon.discountMinor)
      : Number((basePaise * pctBasis + 5000n) / 10000n);
    const safeDiscount = Math.max(0, discountMinor) / 100;
    setCouponDiscount(safeDiscount);
    setCouponFeedback(tManagerUi('coupon_applied_feedback', { code: appliedCoupon.code, amount: formatCollectFeeInr(safeDiscount) }));
  }, [amount, appliedCoupon, tManagerUi]);

  const handleApplyCoupon = useCallback(async () => {
    const clean = couponCode.trim();
    if (!clean) return;
    setCouponStatus('applying');
    setCouponFeedback(null);
    const res = await validateCoupon(clean, selectedStudentId, Math.max(0, toMinorUnits(Number(amount) || 0)));
    if (!res.ok) {
      setAppliedCoupon(null);
      setCouponDiscount(0);
      setCouponStatus('invalid');
      setCouponFeedback(res.message);
      toast.error(res.message, { id: 'manager-finance-collect-fee-coupon-invalid' });
      return;
    }
    const baseRupees = Math.max(0, Number(amount) || 0);
    const basePaise = Math.trunc(Number(baseRupees.toFixed(2).replace('.', '')));
    const clampedMinor = basePaise > 0 ? Math.min(basePaise, res.coupon.discountMinor) : res.coupon.discountMinor;
    const clampedDiscount = Math.max(0, clampedMinor) / 100;
    setCouponCode(res.coupon.code);
    setAppliedCoupon(res.coupon);
    setCouponDiscount(clampedDiscount);
    setCouponStatus('applied');
    const appliedMsg = tManagerUi('coupon_applied_feedback', { code: res.coupon.code, amount: formatCollectFeeInr(clampedDiscount) });
    setCouponFeedback(appliedMsg);
    toast.success(appliedMsg, { id: 'manager-finance-collect-fee-coupon-applied' });
  }, [amount, couponCode, selectedStudentId, setCouponCode, tManagerUi, toMinorUnits, validateCoupon]);

  return { couponDiscount, couponStatus, appliedCoupon, couponFeedback, clearCoupon, handleApplyCoupon };
}
