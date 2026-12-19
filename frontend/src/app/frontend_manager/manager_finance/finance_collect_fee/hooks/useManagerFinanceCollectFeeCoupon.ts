'use client';
// RESPONSIBILITY: Manage coupon application, recalculation, and feedback state for fee collection.

import type { CollectFeeValidatedCoupon } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeData';
import type { ManagerFinanceCollectFeeContractStatus } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeComponentTypes';
import { formatCollectFeeInr } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeUtilities';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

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
    const nextDiscount =
      appliedCoupon.discountType === 'FLAT'
        ? Math.min(baseRupees > 0 ? baseRupees : appliedCoupon.discountValue, appliedCoupon.discountValue)
        : Math.round((baseRupees * appliedCoupon.discountValue) / 100);
    const safeDiscount = Math.max(0, nextDiscount);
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
    const discountRupees = Math.round(res.coupon.discountMinor / 100);
    const clampedDiscount = baseRupees > 0 ? Math.min(baseRupees, discountRupees) : discountRupees;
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
