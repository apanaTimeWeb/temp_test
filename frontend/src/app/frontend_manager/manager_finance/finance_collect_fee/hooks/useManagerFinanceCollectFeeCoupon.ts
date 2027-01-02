'use client';
// RESPONSIBILITY: Manage coupon application, recalculation, and feedback state for fee collection.

import type { CollectFeeValidatedCoupon } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeData';
import type { ManagerFinanceCollectFeeContractStatus } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeComponentTypes';
import { getCollectFeeCurrencyFractionDigits } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeFormatting';
import { formatCollectFeeInr } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeUtilities';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { toast } from '@/lib/toast';

interface UseCollectFeeCouponOptions {
  amount: string;
  couponCode: string;
  selectedStudentId?: string;
  currency?: string;
  toMinorUnits: (major: number) => number;
  formatCurrency?: (minorUnits: number, currencyCode?: string) => string;
  setCouponCode: (code: string) => void;
  validateCoupon: (
    code: string,
    memberId?: string,
    amountMinor?: number,
  ) => Promise<{ ok: true; coupon: CollectFeeValidatedCoupon } | { ok: false; message: string }>;
}

function majorStringToMinorBigInt(major: number, fractionDigits: number): bigint {
  const safe = Math.max(0, Number.isFinite(major) ? major : 0);
  const fixed = safe.toFixed(fractionDigits);
  const [whole, frac = ''] = fixed.split('.');
  const factor = 10n ** BigInt(fractionDigits);
  return BigInt(whole || '0') * factor + BigInt(frac.padEnd(fractionDigits, '0').slice(0, fractionDigits) || '0');
}

export function useManagerFinanceCollectFeeCoupon({
  amount,
  couponCode,
  selectedStudentId,
  currency = 'INR',
  toMinorUnits,
  formatCurrency,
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

  const formatDiscount = useCallback((minorUnits: number, majorValue: number, code: string) => (
    formatCurrency ? formatCurrency(minorUnits, code) : formatCollectFeeInr(majorValue)
  ), [formatCurrency]);

  useEffect(() => {
    if (!appliedCoupon) return;
    const activeCurrency = appliedCoupon.currency || currency || 'INR';
    const digits = getCollectFeeCurrencyFractionDigits(activeCurrency);
    const divisor = 10 ** digits;
    const baseMinor = majorStringToMinorBigInt(Number(amount) || 0, digits);
    const [pw, pf = '00'] = Math.max(0, appliedCoupon.discountValue).toFixed(2).split('.');
    const pctBasis = BigInt(pw) * 100n + BigInt(pf.padEnd(2, '0'));
    const discountMinor = appliedCoupon.discountType === 'FLAT'
      ? Math.min(Number(baseMinor) > 0 ? Number(baseMinor) : appliedCoupon.discountMinor, appliedCoupon.discountMinor)
      : Number((baseMinor * pctBasis + 5000n) / 10000n);
    const safeMinor = Math.max(0, discountMinor);
    const safeDiscount = safeMinor / divisor;
    setCouponDiscount(safeDiscount);
    setCouponFeedback(tManagerUi('coupon_applied_feedback', { code: appliedCoupon.code, amount: formatDiscount(safeMinor, safeDiscount, activeCurrency) }));
  }, [amount, appliedCoupon, currency, formatDiscount, tManagerUi]);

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
    const activeCurrency = res.coupon.currency || currency || 'INR';
    const digits = getCollectFeeCurrencyFractionDigits(activeCurrency);
    const divisor = 10 ** digits;
    const baseMinor = Number(majorStringToMinorBigInt(Number(amount) || 0, digits));
    const clampedMinor = Math.max(0, baseMinor > 0 ? Math.min(baseMinor, res.coupon.discountMinor) : res.coupon.discountMinor);
    const clampedDiscount = clampedMinor / divisor;
    setCouponCode(res.coupon.code);
    setAppliedCoupon(res.coupon);
    setCouponDiscount(clampedDiscount);
    setCouponStatus('applied');
    const appliedMsg = tManagerUi('coupon_applied_feedback', { code: res.coupon.code, amount: formatDiscount(clampedMinor, clampedDiscount, activeCurrency) });
    setCouponFeedback(appliedMsg);
    toast.success(appliedMsg, { id: 'manager-finance-collect-fee-coupon-applied' });
  }, [amount, couponCode, currency, formatDiscount, selectedStudentId, setCouponCode, tManagerUi, toMinorUnits, validateCoupon]);

  return { couponDiscount, couponStatus, appliedCoupon, couponFeedback, clearCoupon, handleApplyCoupon };
}
