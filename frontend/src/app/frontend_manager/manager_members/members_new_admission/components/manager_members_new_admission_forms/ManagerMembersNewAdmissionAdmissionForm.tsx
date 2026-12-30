'use client';
// RESPONSIBILITY: Render the members new admission form with top-of-form Plan selector, offer popup, shift-lock rules, and manual custom days.
import { useTranslations } from 'next-intl';

import { fetchManagerNewAdmissionEnquiryPrefill } from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.api';
import { ManagerMembersNewAdmissionPageHeader } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_forms/ManagerMembersNewAdmissionPageHeader';
import { ManagerMembersNewAdmissionAdmissionDocumentSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionDocumentSection';
import { ManagerMembersNewAdmissionAdmissionEnrollmentSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionEnrollmentSection';
import { ManagerMembersNewAdmissionAdmissionPaymentSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionPaymentSection';
import { ManagerMembersNewAdmissionAdmissionPersonalSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionPersonalSection';
import { ManagerMembersNewAdmissionAdmissionSummary } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionSummary';
import { ManagerMembersNewAdmissionPlanOfferModal } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionPlanOfferModal';
import { ManagerMembersNewAdmissionPlanSelectorSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionPlanSelectorSection';
import type { AdmittedStudentInfo } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionSuccessBanner';
import {
  MANUAL_DURATION_DEFAULT_DAYS,
  MANUAL_PLAN_VALUE,
  isShiftBoundAdmissionPlan,
  parseAdmissionDurationDays,
} from '@/app/frontend_manager/manager_members/members_new_admission/constants/ManagerMembersNewAdmissionManualMode';
import { useManagerNewAdmissionAdmission } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionAdmission';
import { useManagerMembersNewAdmissionConfirm } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionConfirm';
import { useManagerMembersNewAdmissionCoupon } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionCoupon';
import { useManagerMembersNewAdmissionLiveData, type LiveAdmissionOptionsState } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import { parseAdmissionAmountInput, useManagerMembersNewAdmissionSubmit } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionSubmit';
import { useManagerMembersNewAdmissionUnsavedChangesGuard } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionUnsavedChangesGuard';
import { buildLiveAdmissionDerivedData } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionLiveOptionsBuilder';
import { parseAdmissionRupeesToMinor } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionMoneyAndPhone';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type AdmissionPlan = LiveAdmissionOptionsState['plans'][number];

export default function ManagerMembersNewAdmissionAdmissionForm() {
  const tManagerUi = useTranslations('manager.manager_new_admission.ui');
  const { confirm, dialog: unsavedConfirmDialog } = useManagerMembersNewAdmissionConfirm();
  const { form } = useManagerNewAdmissionAdmission();
  const [draftFeedback, setDraftFeedback] = useState<string | null>(null);
  const [admittedStudent, setAdmittedStudent] = useState<AdmittedStudentInfo | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [kycDocFile, setKycDocFile] = useState<File | null>(null);
  const [conversionOrigin, setConversionOrigin] = useState<{ enquiryId: string; name: string } | null>(null);
  const [isOffersModalOpen, setIsOffersModalOpen] = useState(false);
  const [offerFilterShiftId, setOfferFilterShiftId] = useState<string | null>(null);
  const [offerFilterShiftName, setOfferFilterShiftName] = useState<string | null>(null);
  const initialOffersShownRef = useRef(false);
  const seededFeeBranchRef = useRef<string | null>(null);

  const { register, watch, setValue, reset, formState: { errors, isDirty } } = form;
  const router = useRouter();
  const searchParams = useSearchParams();
  useManagerMembersNewAdmissionUnsavedChangesGuard({ isDirty, confirm, router, tManagerUi, replayAnchorOnConfirm: true });

  const { liveBranchId, liveBranchName, liveOptions, validateCoupon, submitLiveAdmission, isOptionsError, refetchOptions } =
    useManagerMembersNewAdmissionLiveData({ branchId: null });
  const urlEnquiryId = searchParams.get('enquiryId')?.trim() || '';
  const urlEnquiryName = searchParams.get('name')?.trim() || '';

  useEffect(() => {
    if (!urlEnquiryId) return;
    if (!UUID_REGEX.test(urlEnquiryId)) {
      if (urlEnquiryName) setValue('fullName', urlEnquiryName, { shouldValidate: true, shouldDirty: false });
      setConversionOrigin({ enquiryId: urlEnquiryId, name: urlEnquiryName || 'Enquiry Lead' });
      return;
    }
    let cancelled = false;
    void fetchManagerNewAdmissionEnquiryPrefill(urlEnquiryId).then((res) => {
      if (cancelled) return;
      if (res.success) {
        const parsed = res.data;
        if (parsed.name) setValue('fullName', parsed.name, { shouldValidate: true, shouldDirty: true });
        if (parsed.phone) setValue('phone', parsed.phone, { shouldValidate: true, shouldDirty: true });
        if (parsed.preferredShift && parsed.preferredShift !== 'Not specified') {
          setValue('shift', parsed.preferredShift, { shouldValidate: true, shouldDirty: true });
        }
        if (parsed.notes) setValue('remarks', `Converted from Enquiry: ${parsed.notes}`, { shouldValidate: false, shouldDirty: true });
        setConversionOrigin({ enquiryId: parsed.id, name: parsed.name || urlEnquiryName || 'Enquiry Lead' });
        return;
      }
      if (urlEnquiryName) setValue('fullName', urlEnquiryName, { shouldValidate: true, shouldDirty: false });
      setConversionOrigin({ enquiryId: urlEnquiryId, name: urlEnquiryName || 'Enquiry Lead' });
    });
    return () => { cancelled = true; };
  }, [setValue, urlEnquiryId, urlEnquiryName]);

  const watchedPlan = watch('plan') ?? '';
  const watchedDurationDays = watch('durationDays') ?? '';
  const watchedShift = watch('shift') ?? '';
  const watchedSeat = watch('seat') ?? '';
  const watchedFloor = watch('floor') ?? '';
  const watchedLocker = watch('locker') ?? '';
  const watchedAmountPaid = watch('amountPaid');
  const watchedDiscount = watch('manualDiscount');
  const watchedRegFee = watch('registrationFee');
  const watchedSecDeposit = watch('securityDeposit');
  const watchedPaymentType = watch('paymentType');
  const watchedCouponCode = watch('couponCode');

  const selectedPlan = useMemo<AdmissionPlan | null>(() => {
    if (!watchedPlan || watchedPlan === MANUAL_PLAN_VALUE) return null;
    return liveOptions.plans.find((p) => p.name === watchedPlan || p.id === watchedPlan) ?? null;
  }, [liveOptions.plans, watchedPlan]);

  const activeDurationDays = selectedPlan
    ? selectedPlan.durationDays
    : parseAdmissionDurationDays(watchedDurationDays, MANUAL_DURATION_DEFAULT_DAYS);

  const selectedShifts = useMemo(() => {
    if (!watchedShift) return [];
    if (watchedShift.includes('+')) return watchedShift.split('+').map((s) => s.trim().replace(/\(.*\)/, '').trim());
    return [watchedShift.replace(/\(.*\)/, '').trim()].filter(Boolean);
  }, [watchedShift]);

  const eligibleShiftMeta = useMemo(() => {
    if (!selectedPlan || !isShiftBoundAdmissionPlan(selectedPlan)) {
      return { ids: null as string[] | null, locked: false };
    }
    const boundIds = new Set((selectedPlan.applicableShiftIds ?? []).map((id) => id.toLowerCase()));
    const names = liveOptions.shifts.filter((s) => boundIds.has(s.id.toLowerCase())).map((s) => s.name);
    const locked = selectedPlan.shiftSelectionMode === 'ALL_COMBO' || boundIds.size === 1;
    return { ids: names, locked };
  }, [selectedPlan, liveOptions.shifts]);

  const applyPlanChoice = useCallback((plan: AdmissionPlan | null) => {
    if (!plan) {
      setValue('plan', MANUAL_PLAN_VALUE, { shouldValidate: true, shouldDirty: true });
      if (!watchedDurationDays) setValue('durationDays', String(MANUAL_DURATION_DEFAULT_DAYS), { shouldDirty: false });
      return;
    }
    setValue('plan', plan.name, { shouldValidate: true, shouldDirty: true });
    setValue('durationDays', String(plan.durationDays), { shouldValidate: true, shouldDirty: true });
    if (isShiftBoundAdmissionPlan(plan)) {
      const boundIds = new Set((plan.applicableShiftIds ?? []).map((id) => id.toLowerCase()));
      const matched = liveOptions.shifts.filter((s) => boundIds.has(s.id.toLowerCase()));
      if (plan.shiftSelectionMode === 'ALL_COMBO' || boundIds.size === 1) {
        const names = matched.map((s) => s.name);
        const consolidated = names.length === 1 ? names[0] : `${names.join(' + ')} (Multi-Shift)`;
        setValue('shift', consolidated, { shouldValidate: true, shouldDirty: true });
      } else {
        const allowedNames = new Set(matched.map((s) => s.name));
        const kept = selectedShifts.filter((s) => allowedNames.has(s));
        const nextShifts = kept.length > 0
          ? (plan.shiftSelectionMode === 'ANY_ONE' ? [kept[0]] : kept)
          : (matched[0] ? [matched[0].name] : []);
        const consolidated = nextShifts.length === 0 ? '' : nextShifts.length === 1 ? nextShifts[0] : `${nextShifts.join(' + ')} (Multi-Shift)`;
        setValue('shift', consolidated, { shouldValidate: true, shouldDirty: true });
      }
    }
  }, [liveOptions.shifts, selectedShifts, setValue, watchedDurationDays]);

  const handlePlanDropdownChange = useCallback((value: string) => {
    if (!value || value === MANUAL_PLAN_VALUE) {
      applyPlanChoice(null);
      return;
    }
    const found = liveOptions.plans.find((p) => p.name === value || p.id === value) ?? null;
    applyPlanChoice(found);
  }, [applyPlanChoice, liveOptions.plans]);

  const handleToggleShift = (shiftName: string) => {
    if (eligibleShiftMeta.locked) return;
    const isFullDay = (name: string) => /\bfull[\s_-]*day\b/i.test(name);
    let nextShifts: string[];
    if (selectedPlan && isShiftBoundAdmissionPlan(selectedPlan) && selectedPlan.shiftSelectionMode === 'ANY_ONE') {
      nextShifts = selectedShifts.includes(shiftName) ? [] : [shiftName];
    } else if (selectedShifts.includes(shiftName)) {
      nextShifts = selectedShifts.filter((s) => s !== shiftName);
    } else if (isFullDay(shiftName)) {
      // Full Day covers all daily shifts: deselect any other selected shifts.
      nextShifts = [shiftName];
    } else {
      // Selecting a regular shift strips Full Day so double-charging cannot happen.
      nextShifts = [...selectedShifts.filter((s) => !isFullDay(s)), shiftName];
    }
    const consolidated = nextShifts.length === 0 ? '' : nextShifts.length === 1 ? nextShifts[0] : `${nextShifts.join(' + ')} (Multi-Shift)`;
    setValue('shift', consolidated, { shouldValidate: true, shouldDirty: true });

    // Open matching offer popup ONLY when Manager selects a shift in Manual (no-plan) mode and matching plans exist.
    const wasSelected = selectedShifts.includes(shiftName);
    if (!selectedPlan && !wasSelected && liveOptions.plans.length > 0) {
      const shiftObj = liveOptions.shifts.find((s) => s.name === shiftName || s.id === shiftName);
      if (shiftObj) {
        const hasMatch = liveOptions.plans.some((p) =>
          !isShiftBoundAdmissionPlan(p) || (p.applicableShiftIds ?? []).some((id) => id.toLowerCase() === shiftObj.id.toLowerCase()),
        );
        if (hasMatch) {
          setOfferFilterShiftId(shiftObj.id);
          setOfferFilterShiftName(shiftObj.name);
          setIsOffersModalOpen(true);
        }
      }
    }
  };

  // Auto-open offers popup ONCE when form first loads with active plans.
  useEffect(() => {
    if (initialOffersShownRef.current || liveOptions.plans.length === 0) return;
    initialOffersShownRef.current = true;
    setOfferFilterShiftId(null);
    setOfferFilterShiftName(null);
    setIsOffersModalOpen(true);
  }, [liveOptions.plans.length]);

  useEffect(() => {
    if (!watchedPlan) setValue('plan', MANUAL_PLAN_VALUE, { shouldDirty: false });
    if (!watchedDurationDays) setValue('durationDays', String(MANUAL_DURATION_DEFAULT_DAYS), { shouldDirty: false });
  }, [watchedPlan, watchedDurationDays, setValue]);

  const baseDerived = useMemo(
    () => buildLiveAdmissionDerivedData({
      liveOptions, watchedFloor, watchedShift, selectedShifts, watchedPlan, watchedSeat, watchedLocker,
      durationDays: activeDurationDays,
      manualDiscount: 0,
      registrationFee: parseAdmissionAmountInput(watchedRegFee, 0),
      securityDeposit: parseAdmissionAmountInput(watchedSecDeposit, 0),
    }),
    [liveOptions, watchedFloor, watchedShift, selectedShifts, watchedPlan, watchedSeat, watchedLocker, activeDurationDays, watchedRegFee, watchedSecDeposit],
  );

  // OPS-14: Coupon % preview base matches BE expectedGrossMinor (netBeforeTenure - tenureDiscount + regFee).
  const preCouponGrossRupees = Math.max(
    0,
    Number((baseDerived.calcResult.netBeforeManualDiscount + baseDerived.calcResult.registrationFeeAmount).toFixed(2)),
  );
  const { appliedCoupon, couponStatus, couponMessage, couponDiscountRupees, handleApplyCoupon, handleClearCoupon, resetCouponState } =
    useManagerMembersNewAdmissionCoupon({
      watchedCouponCode: watchedCouponCode ?? '',
      preCouponPayableRupees: preCouponGrossRupees,
      setValue,
      validateCoupon,
    });

  const rawManualDiscount = parseAdmissionAmountInput(watchedDiscount, 0);
  const maxAllowedManualDiscount = Math.max(0, Number((preCouponGrossRupees - couponDiscountRupees).toFixed(2)));
  const clampedManualDiscount = Math.min(rawManualDiscount, maxAllowedManualDiscount);

  const { floorOptions, seatOptions, lockerOptions, referrerOptions, liveShifts, planOptions, calcResult } = useMemo(
    () => (couponDiscountRupees > 0 || clampedManualDiscount > 0)
      ? buildLiveAdmissionDerivedData({
          liveOptions, watchedFloor, watchedShift, selectedShifts, watchedPlan, watchedSeat, watchedLocker,
          durationDays: activeDurationDays,
          manualDiscount: clampedManualDiscount + couponDiscountRupees,
          registrationFee: parseAdmissionAmountInput(watchedRegFee, 0),
          securityDeposit: parseAdmissionAmountInput(watchedSecDeposit, 0),
        })
      : baseDerived,
    [baseDerived, couponDiscountRupees, clampedManualDiscount, liveOptions, watchedFloor, watchedShift, selectedShifts, watchedPlan, watchedSeat, watchedLocker, activeDurationDays, watchedRegFee, watchedSecDeposit],
  );

  useEffect(() => {
    const rules = liveOptions.pricingRules;
    if (!liveBranchId || !rules || seededFeeBranchRef.current === liveBranchId) return;
    seededFeeBranchRef.current = liveBranchId;
    if (!(watchedRegFee ?? '').trim() && Number.isFinite(rules.defaultRegistrationFee) && rules.defaultRegistrationFee >= 0) {
      setValue('registrationFee', String(Number(rules.defaultRegistrationFee.toFixed(2))), { shouldDirty: false, shouldValidate: false });
    }
    if (!(watchedSecDeposit ?? '').trim() && Number.isFinite(rules.defaultSecurityDeposit) && rules.defaultSecurityDeposit >= 0) {
      setValue('securityDeposit', String(Number(rules.defaultSecurityDeposit.toFixed(2))), { shouldDirty: false, shouldValidate: false });
    }
  }, [liveBranchId, liveOptions.pricingRules, watchedRegFee, watchedSecDeposit, setValue]);

  useEffect(() => {
    if (watchedPaymentType !== 'partial' && calcResult.finalPayable >= 0 && liveBranchId) {
      setValue('amountPaid', String(calcResult.finalPayable), { shouldValidate: true });
    }
  }, [calcResult.finalPayable, liveBranchId, watchedPaymentType, setValue]);

  const baseAmountMinor = parseAdmissionRupeesToMinor(calcResult.grossTenureFee);
  const discountMinor = parseAdmissionRupeesToMinor(calcResult.manualDiscountAmount);
  const summaryDiscountMinor = parseAdmissionRupeesToMinor(calcResult.tenureDiscountAmount) + discountMinor;
  const totalPayableMinor = parseAdmissionRupeesToMinor(calcResult.finalPayable);
  const amountPaidMinor = parseAdmissionRupeesToMinor(parseAdmissionAmountInput(watchedAmountPaid, calcResult.finalPayable));

  const { isSubmitting, runSubmit } = useManagerMembersNewAdmissionSubmit({
    selectedShifts, finalPayable: calcResult.finalPayable, discountMinor, appliedCoupon, conversionOrigin,
    maxManualDiscount: maxAllowedManualDiscount,
    photoFile, kycDocFile, submitLiveAdmission,
    onSuccess: (student, msg) => {
      const selectedLockerObj = watchedLocker
        ? liveOptions.availableLockers.find((l) => l.lockerCode === watchedLocker || l.id === watchedLocker)
        : undefined;
      const lockerRentMinorRaw = selectedLockerObj?.monthlyRentMinor
        ?? (liveOptions.lockerPolicy?.monthlyRentMinor != null ? String(liveOptions.lockerPolicy.monthlyRentMinor) : undefined);
      const selectedShiftTimings = selectedShifts
        .map((name) => liveOptions.shifts.find((s) => s.name === name))
        .filter((s): s is NonNullable<typeof s> => Boolean(s && s.startTime && s.endTime))
        .map((s) => `${s.startTime}–${s.endTime}`)
        .join(', ');
      setPhotoFile(null);
      setKycDocFile(null);
      setAdmittedStudent({
        ...student,
        plan: student.plan === '__MANUAL__' ? `Manual (${activeDurationDays}d)` : student.plan,
        branchName: liveBranchName || undefined,
        shiftTiming: selectedShiftTimings || undefined,
        locker: selectedLockerObj?.lockerCode || (watchedLocker || undefined),
        lockerRent: lockerRentMinorRaw && /^\d+$/.test(lockerRentMinorRaw)
          ? String(Number(lockerRentMinorRaw) / 100)
          : undefined,
      });
      setDraftFeedback(msg);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    },
  });

  const handleResetAdmission = () => {
    reset(); resetCouponState(); setPhotoFile(null); setKycDocFile(null); setAdmittedStudent(null); setDraftFeedback(null);
  };

  const submit = form.handleSubmit(
    (values) => {
      const rules = liveOptions.pricingRules;
      const defaultReg = Math.max(0, Number(rules?.defaultRegistrationFee ?? 0) || 0);
      const regVal = parseAdmissionAmountInput(values.registrationFee, 0);
      if (defaultReg > 0 && regVal < defaultReg && !values.waiveRegistrationFee) {
        toast.error('Please explicitly confirm the registration fee waiver checkbox before submitting a reduced fee.', { id: 'new-admission-waiver-required' });
        document.getElementById('admission-reg-waiver')?.focus();
        return;
      }
      if (rawManualDiscount > maxAllowedManualDiscount) {
        toast.error('Manual discount plus coupon cannot exceed the gross payable amount.', { id: 'new-admission-discount-clamped' });
        document.getElementById('admission-discount')?.focus();
        return;
      }
      return runSubmit(values);
    },
    (validationErrors) => {
      const firstEntry = Object.entries(validationErrors).find(([, item]) => Boolean(item?.message));
      const text = typeof firstEntry?.[1]?.message === 'string' && firstEntry[1].message.trim()
        ? firstEntry[1].message
        : tManagerUi('admission_could_not_be_completed_please_try_again');
      toast.error(text, { id: 'new-admission-validation-error' });
      const fieldIdMap: Record<string, string> = {
        fullName: 'admission-full-name', phone: 'admission-phone', email: 'admission-email',
        gender: 'admission-gender', dob: 'admission-dob', parentPhone: 'admission-parent-phone',
        shift: 'admission-shift', seat: 'admission-seat', plan: 'admission-plan', durationDays: 'admission-duration-days',
        paymentMode: 'admission-payment-mode', amountPaid: 'admission-amount',
      };
      const targetId = firstEntry ? fieldIdMap[firstEntry[0]] : undefined;
      const targetEl = targetId ? document.getElementById(targetId) : document.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (targetEl) { targetEl.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' }); targetEl.focus({ preventScroll: true }); }
    },
  );

  return (
    <>
      {unsavedConfirmDialog}
      <ManagerMembersNewAdmissionPlanOfferModal
        isOpen={isOffersModalOpen}
        plans={liveOptions.plans}
        shifts={liveOptions.shifts}
        filterShiftId={offerFilterShiftId}
        filterShiftName={offerFilterShiftName}
        activePlanName={watchedPlan}
        onSelectPlan={(plan) => { applyPlanChoice(plan); setIsOffersModalOpen(false); }}
        onContinueManual={() => { if (!selectedPlan) applyPlanChoice(null); setIsOffersModalOpen(false); }}
        onClose={() => setIsOffersModalOpen(false)}
      />
      <div className="mgr-page w-full max-w-full min-w-0 overflow-x-clip" data-testid="manager-new-admission-page">
        <ManagerMembersNewAdmissionPageHeader
          tManagerUi={tManagerUi} admittedStudent={admittedStudent} onResetAdmission={handleResetAdmission}
          draftFeedback={draftFeedback} conversionOrigin={conversionOrigin} onDismissConversionOrigin={() => setConversionOrigin(null)}
        />
        {isOptionsError ? (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
            <span>{tManagerUi('admission_could_not_be_completed_please_try_again')}</span>
            <button type="button" onClick={() => void refetchOptions()} className="min-h-11 rounded-md border border-danger bg-card px-3 py-1 text-xs font-medium text-text-primary hover:bg-surface-hover">
              {tManagerUi('retry')}
            </button>
          </div>
        ) : null}
        <form onSubmit={submit} noValidate className="w-full max-w-full min-w-0" data-testid="manager-new-admission-form">
          <div className="mgr-admission-layout w-full max-w-full min-w-0">
            <div className="mgr-admission-main w-full max-w-full min-w-0">
              <ManagerMembersNewAdmissionPlanSelectorSection
                register={register} errors={errors} setValue={setValue} plans={liveOptions.plans} shifts={liveOptions.shifts}
                watchedPlan={watchedPlan} watchedDurationDays={watchedDurationDays} selectedPlan={selectedPlan}
                onPlanChoiceChange={handlePlanDropdownChange}
                onOpenOffersModal={() => { setOfferFilterShiftId(null); setOfferFilterShiftName(null); setIsOffersModalOpen(true); }}
              />
              <ManagerMembersNewAdmissionAdmissionPersonalSection register={register} errors={errors} setValue={setValue} watch={watch} branchName={liveBranchName} referrerOptions={referrerOptions} onPhotoFileChange={setPhotoFile} />
              <ManagerMembersNewAdmissionAdmissionEnrollmentSection
                register={register} errors={errors} setValue={setValue} watch={watch} selectedShifts={selectedShifts}
                onToggleShift={handleToggleShift} watchedShift={watchedShift} liveShifts={liveShifts}
                effectiveMonthlyRate={calcResult.effectiveMonthlyShiftFee} floorOptions={floorOptions}
                seatOptions={seatOptions} lockerOptions={lockerOptions}
                eligibleShiftIds={eligibleShiftMeta.ids} shiftsLockedByPlan={eligibleShiftMeta.locked}
              />
              <ManagerMembersNewAdmissionAdmissionDocumentSection setValue={setValue} watch={watch} onDocumentFileChange={setKycDocFile} />
              <ManagerMembersNewAdmissionAdmissionPaymentSection
                register={register} errors={errors} setValue={setValue} watch={watch} planOptions={planOptions}
                effectiveMonthlyRate={calcResult.effectiveMonthlyShiftFee} finalPayable={calcResult.finalPayable}
                watchedLocker={watchedLocker} couponStatus={couponStatus} couponMessage={couponMessage}
                appliedCouponCode={appliedCoupon?.code ?? null} onApplyCoupon={() => void handleApplyCoupon()}
                onClearCoupon={handleClearCoupon} defaultRegistrationFee={liveOptions.pricingRules?.defaultRegistrationFee}
                defaultSecurityDeposit={liveOptions.pricingRules?.defaultSecurityDeposit}
                lockerPolicySecurityDeposit={
                  liveOptions.lockerPolicy &&
                  typeof liveOptions.lockerPolicy.securityDepositMinor === 'number' &&
                  liveOptions.lockerPolicy.securityDepositMinor >= 0
                    ? liveOptions.lockerPolicy.securityDepositMinor / 100
                    : undefined
                }
                durationDays={activeDurationDays} selectedPlanLabel={selectedPlan?.name}
                maxManualDiscount={maxAllowedManualDiscount}
              />
            </div>
            <ManagerMembersNewAdmissionAdmissionSummary
              smartIdPreview="SM-AUTO" plan={watchedPlan} shift={watchedShift} seat={watchedSeat} locker={watchedLocker}
              baseAmountMinor={baseAmountMinor} discountMinor={summaryDiscountMinor} totalPayableMinor={totalPayableMinor}
              amountPaidMinor={amountPaidMinor} currency="INR"
              pricingAvailable={Boolean(calcResult.finalPayable !== undefined && calcResult.grossTenureFee >= 0)}
              isSubmitting={isSubmitting} canSubmit={!isSubmitting} hasUnsavedChanges={isDirty}
              breakdown={calcResult.breakdown}
              durationLabel={selectedPlan ? `${selectedPlan.durationDays} days (Locked)` : `${activeDurationDays} days (Manual)`}
            />
          </div>
        </form>
      </div>
    </>
  );
}
