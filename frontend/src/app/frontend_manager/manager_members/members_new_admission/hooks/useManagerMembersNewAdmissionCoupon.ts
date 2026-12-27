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
    const rawRupees =
      appliedCoupon.discountType === 'PERCENT'
        ? Number(((preCouponPayableRupees * appliedCoupon.discountValue) / 100).toFixed(2))
        : Number((appliedCoupon.discountMinor / 100).toFixed(2));
    return Number(Math.min(preCouponPayableRupees, Math.max(0, rawRupees)).toFixed(2));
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
