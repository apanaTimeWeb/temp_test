'use client';

import type { NewAdmissionCouponValidationPayload } from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.api';
import type { ManagerMembersNewAdmissionAdmissionFormValues } from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionAdmissionSchema';
import { parseAdmissionRupeesToMinor } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionMoneyAndPhone';
import { formatAdmissionInr } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { useEffect, useMemo, useState } from 'react';
import type { UseFormSetValue } from 'react-hook-form';
import { toast } from '@/lib/toast';

export interface AppliedAdmissionCoupon {
  couponId: string;
  code: string;
  discountType: 'FLAT' | 'PERCENT';
  discountValue: number;
  discountMinor: number;
}

/** Manages coupon validation lifecycle and derived rupee discount for the admission form. */
export function useManagerMembersNewAdmissionCoupon(params: {
  watchedCouponCode: string;
  preCouponPayableRupees: number;
  setValue: UseFormSetValue<ManagerMembersNewAdmissionAdmissionFormValues>;
  validateCoupon: (
    code: string,
    amountMinor: number,
  ) => Promise<{ success: true; data: NewAdmissionCouponValidationPayload; message: string } | { success: false; message: string }>;
}) {
  const { watchedCouponCode, preCouponPayableRupees, setValue, validateCoupon } = params;
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedAdmissionCoupon | null>(null);
  const [couponStatus, setCouponStatus] = useState<'idle' | 'applying' | 'applied' | 'invalid'>('idle');
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  const couponDiscountRupees = useMemo(() => {
    if (!appliedCoupon || preCouponPayableRupees <= 0) return 0;
    const grossMinor = BigInt(Math.max(0, parseAdmissionRupeesToMinor(preCouponPayableRupees)));
    if (grossMinor <= 0n) return 0;
    let discountMinorBig = 0n;
    if (appliedCoupon.discountType === 'PERCENT') {
      const scaledStr = Number(appliedCoupon.discountValue || 0).toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
      const dot = scaledStr.indexOf('.');
      const num = dot < 0 ? BigInt(scaledStr || '0') : BigInt(scaledStr.replace('.', '') || '0');
      const den = dot < 0 ? 1n : 10n ** BigInt(scaledStr.length - dot - 1);
      discountMinorBig = (grossMinor * num + (den * 100n) / 2n) / (den * 100n);
    } else {
      discountMinorBig = BigInt(Math.max(0, Math.round(appliedCoupon.discountMinor)));
    }
    const clampedBig = discountMinorBig > grossMinor ? grossMinor : discountMinorBig;
    return Number(clampedBig) / 100;
  }, [appliedCoupon, preCouponPayableRupees]);

  useEffect(() => {
    const normalizedInput = watchedCouponCode.trim().toUpperCase();
    if (appliedCoupon && normalizedInput !== appliedCoupon.code) {
      setAppliedCoupon(null);
      setCouponStatus('idle');
      setCouponMessage(null);
    } else if (!normalizedInput && couponStatus === 'invalid') {
      setCouponStatus('idle');
      setCouponMessage(null);
    }
  }, [watchedCouponCode, appliedCoupon, couponStatus]);

  const handleApplyCoupon = async () => {
    const normalized = watchedCouponCode.trim().toUpperCase();
    if (!normalized) {
      setAppliedCoupon(null);
      setCouponStatus('idle');
      setCouponMessage(null);
      return;
    }
    setCouponStatus('applying');
    setCouponMessage(null);
    const validationResult = await validateCoupon(normalized, Math.max(0, parseAdmissionRupeesToMinor(preCouponPayableRupees)));
    if (!validationResult.success) {
      setAppliedCoupon(null);
      setCouponStatus('invalid');
      setCouponMessage(validationResult.message);
      toast.error(validationResult.message, { id: 'new-admission-coupon-error' });
      return;
    }
    const savedRupees = Number(Math.min(preCouponPayableRupees, Math.max(0, validationResult.data.discountMinor / 100)).toFixed(2));
    setAppliedCoupon({
      couponId: validationResult.data.couponId,
      code: validationResult.data.code,
      discountType: validationResult.data.discountType,
      discountValue: validationResult.data.discountValue,
      discountMinor: validationResult.data.discountMinor,
    });
    setValue('couponCode', validationResult.data.code, { shouldDirty: true });
    setCouponStatus('applied');
    const successText = `Coupon ${validationResult.data.code} applied (-${formatAdmissionInr(savedRupees)})`;
    setCouponMessage(successText);
    toast.success(successText, { id: 'new-admission-coupon-applied' });
  };

  const handleClearCoupon = () => {
    setAppliedCoupon(null);
    setCouponStatus('idle');
    setCouponMessage(null);
    setValue('couponCode', '', { shouldDirty: true });
  };

  const resetCouponState = () => {
    setAppliedCoupon(null);
    setCouponStatus('idle');
    setCouponMessage(null);
  };

  return { appliedCoupon, couponStatus, couponMessage, couponDiscountRupees, handleApplyCoupon, handleClearCoupon, resetCouponState };
}
