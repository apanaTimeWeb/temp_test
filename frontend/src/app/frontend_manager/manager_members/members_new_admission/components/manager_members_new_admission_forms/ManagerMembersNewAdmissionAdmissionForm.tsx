'use client';
// RESPONSIBILITY: Render the members new admission form with dynamic shift/tenure pricing and strict fee/deposit separation.
import { useTranslations } from 'next-intl';

import { fetchManagerNewAdmissionEnquiryPrefill } from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.api';
import { ManagerMembersNewAdmissionPageHeader } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_forms/ManagerMembersNewAdmissionPageHeader';
import { ManagerMembersNewAdmissionAdmissionDocumentSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionDocumentSection';
import { ManagerMembersNewAdmissionAdmissionEnrollmentSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionEnrollmentSection';
import { ManagerMembersNewAdmissionAdmissionPaymentSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionPaymentSection';
import { ManagerMembersNewAdmissionAdmissionPersonalSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionPersonalSection';
import { ManagerMembersNewAdmissionAdmissionSummary } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionSummary';
import type { AdmittedStudentInfo } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionSuccessBanner';
import { useManagerNewAdmissionAdmission } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionAdmission';
import { useManagerMembersNewAdmissionConfirm } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionConfirm';
import { useManagerMembersNewAdmissionCoupon } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionCoupon';
import { useManagerMembersNewAdmissionLiveData } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import { parseAdmissionAmountInput, useManagerMembersNewAdmissionSubmit } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionSubmit';
import { useManagerMembersNewAdmissionUnsavedChangesGuard } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionUnsavedChangesGuard';
import { buildLiveAdmissionDerivedData } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionLiveOptionsBuilder';
import { parseAdmissionRupeesToMinor } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionMoneyAndPhone';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ManagerMembersNewAdmissionAdmissionForm() {
  const tManagerUi = useTranslations('manager.manager_new_admission.ui');
  const { confirm, dialog: unsavedConfirmDialog } = useManagerMembersNewAdmissionConfirm();
  const { form } = useManagerNewAdmissionAdmission();
  const [draftFeedback, setDraftFeedback] = useState<string | null>(null);
  const [admittedStudent, setAdmittedStudent] = useState<AdmittedStudentInfo | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [kycDocFile, setKycDocFile] = useState<File | null>(null);
  const [conversionOrigin, setConversionOrigin] = useState<{ enquiryId: string; name: string } | null>(null);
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

  const watchedPlan = watch('plan');
  const watchedShift = watch('shift');
  const watchedSeat = watch('seat');
  const watchedFloor = watch('floor');
  const watchedLocker = watch('locker');
  const watchedAmountPaid = watch('amountPaid');
  const watchedDiscount = watch('manualDiscount');
  const watchedRegFee = watch('registrationFee');
  const watchedSecDeposit = watch('securityDeposit');
  const watchedPaymentType = watch('paymentType');
  const watchedCouponCode = watch('couponCode');

  const selectedShifts = useMemo(() => {
    if (!watchedShift) return [];
    if (watchedShift.includes('+')) return watchedShift.split('+').map((s) => s.trim().replace(/\(.*\)/, '').trim());
    return [watchedShift.replace(/\(.*\)/, '').trim()].filter(Boolean);
  }, [watchedShift]);

  const handleToggleShift = (shiftId: string) => {
    const nextShifts = selectedShifts.includes(shiftId) ? selectedShifts.filter((s) => s !== shiftId) : [...selectedShifts, shiftId];
    const consolidated = nextShifts.length === 0 ? '' : nextShifts.length === 1 ? nextShifts[0] : `${nextShifts.join(' + ')} (Multi-Shift)`;
    setValue('shift', consolidated, { shouldValidate: true, shouldDirty: true });
  };

  const baseDerived = useMemo(
    () =>
      buildLiveAdmissionDerivedData({
        liveOptions,
        watchedFloor: watchedFloor ?? '',
        watchedShift: watchedShift ?? '',
        selectedShifts,
        watchedPlan: watchedPlan ?? '',
        watchedSeat: watchedSeat ?? '',
        watchedLocker: watchedLocker ?? '',
        manualDiscount: parseAdmissionAmountInput(watchedDiscount, 0),
        registrationFee: parseAdmissionAmountInput(watchedRegFee, 0),
        securityDeposit: parseAdmissionAmountInput(watchedSecDeposit, 0),
      }),
    [liveOptions, watchedFloor, watchedShift, selectedShifts, watchedPlan, watchedSeat, watchedLocker, watchedDiscount, watchedRegFee, watchedSecDeposit],
  );

  const { appliedCoupon, couponStatus, couponMessage, couponDiscountRupees, handleApplyCoupon, handleClearCoupon, resetCouponState } =
    useManagerMembersNewAdmissionCoupon({
      watchedCouponCode: watchedCouponCode ?? '',
      // Match BE computeAuthoritativeGrossMinor: evaluate coupon against payable BEFORE manual discount.
      preCouponPayableRupees: Number((baseDerived.calcResult.finalPayable + baseDerived.calcResult.manualDiscountAmount).toFixed(2)),
      setValue,
      validateCoupon,
    });

  const { floorOptions, seatOptions, lockerOptions, referrerOptions, liveShifts, planOptions, calcResult } = useMemo(
    () =>
      couponDiscountRupees > 0
        ? buildLiveAdmissionDerivedData({
            liveOptions,
            watchedFloor: watchedFloor ?? '',
            watchedShift: watchedShift ?? '',
            selectedShifts,
            watchedPlan: watchedPlan ?? '',
            watchedSeat: watchedSeat ?? '',
            watchedLocker: watchedLocker ?? '',
            manualDiscount: parseAdmissionAmountInput(watchedDiscount, 0) + couponDiscountRupees,
            registrationFee: parseAdmissionAmountInput(watchedRegFee, 0),
            securityDeposit: parseAdmissionAmountInput(watchedSecDeposit, 0),
          })
        : baseDerived,
    [baseDerived, couponDiscountRupees, liveOptions, watchedFloor, watchedShift, selectedShifts, watchedPlan, watchedSeat, watchedLocker, watchedDiscount, watchedRegFee, watchedSecDeposit],
  );

  useEffect(() => {
    if (!watchedPlan && planOptions.length > 0 && planOptions[0]) setValue('plan', planOptions[0].label, { shouldDirty: false });
  }, [watchedPlan, planOptions, setValue]);

  useEffect(() => {
    const rules = liveOptions.pricingRules;
    if (!liveBranchId || !rules || seededFeeBranchRef.current === liveBranchId) return;
    seededFeeBranchRef.current = liveBranchId;
    const currentReg = (watchedRegFee ?? '').trim();
    const currentDep = (watchedSecDeposit ?? '').trim();
    if (!currentReg && Number.isFinite(rules.defaultRegistrationFee) && rules.defaultRegistrationFee >= 0) {
      setValue('registrationFee', String(Math.round(rules.defaultRegistrationFee)), { shouldDirty: false, shouldValidate: false });
    }
    if (!currentDep && Number.isFinite(rules.defaultSecurityDeposit) && rules.defaultSecurityDeposit >= 0) {
      setValue('securityDeposit', String(Math.round(rules.defaultSecurityDeposit)), { shouldDirty: false, shouldValidate: false });
    }
  }, [liveBranchId, liveOptions.pricingRules, watchedRegFee, watchedSecDeposit, setValue]);

  useEffect(() => {
    if (watchedPaymentType !== 'partial' && calcResult.finalPayable >= 0 && liveBranchId) {
      setValue('amountPaid', String(calcResult.finalPayable), { shouldValidate: true });
    }
  }, [calcResult.finalPayable, liveBranchId, watchedPaymentType, setValue]);

  const baseAmountMinor = parseAdmissionRupeesToMinor(calcResult.grossTenureFee);
  // Tenure discount is already deducted inside BE computeAuthoritativeGrossMinor for shift-derived plans; submit only manual/coupon discountMinor.
  const discountMinor = parseAdmissionRupeesToMinor(calcResult.manualDiscountAmount);
  const summaryDiscountMinor = parseAdmissionRupeesToMinor(calcResult.tenureDiscountAmount) + discountMinor;
  const totalPayableMinor = parseAdmissionRupeesToMinor(calcResult.finalPayable);
  const amountPaidMinor = parseAdmissionRupeesToMinor(parseAdmissionAmountInput(watchedAmountPaid, calcResult.finalPayable));

  const { isSubmitting, runSubmit } = useManagerMembersNewAdmissionSubmit({
    selectedShifts,
    finalPayable: calcResult.finalPayable,
    discountMinor,
    appliedCoupon,
    conversionOrigin,
    photoFile,
    kycDocFile,
    submitLiveAdmission,
    onSuccess: (student, msg) => {
      setPhotoFile(null);
      setKycDocFile(null);
      setAdmittedStudent(student);
      setDraftFeedback(msg);
    },
  });

  const handleResetAdmission = () => {
    reset();
    resetCouponState();
    setPhotoFile(null);
    setKycDocFile(null);
    setAdmittedStudent(null);
    setDraftFeedback(null);
  };

  const submit = form.handleSubmit(
    (values) => runSubmit(values),
    (validationErrors) => {
      const firstEntry = Object.entries(validationErrors).find(([, item]) => Boolean(item?.message));
      const text = typeof firstEntry?.[1]?.message === 'string' && firstEntry[1].message.trim()
        ? firstEntry[1].message
        : tManagerUi('admission_could_not_be_completed_please_try_again');
      toast.error(text, { id: 'new-admission-validation-error' });
      const fieldIdMap: Record<string, string> = {
        fullName: 'admission-full-name', phone: 'admission-phone', email: 'admission-email',
        gender: 'admission-gender', dob: 'admission-dob', parentPhone: 'admission-parent-phone',
        shift: 'admission-shift', seat: 'admission-seat', plan: 'admission-plan',
        paymentMode: 'admission-payment-mode', amountPaid: 'admission-amount',
      };
      const targetId = firstEntry ? fieldIdMap[firstEntry[0]] : undefined;
      const targetEl = targetId
        ? document.getElementById(targetId)
        : document.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (targetEl) {
        targetEl.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        targetEl.focus({ preventScroll: true });
      }
    },
  );

  return (
    <>
      {unsavedConfirmDialog}
      <div className="mgr-page w-full max-w-full min-w-0 overflow-x-clip" data-testid="manager-new-admission-page">
        <ManagerMembersNewAdmissionPageHeader
          tManagerUi={tManagerUi}
          admittedStudent={admittedStudent}
          onResetAdmission={handleResetAdmission}
          draftFeedback={draftFeedback}
          conversionOrigin={conversionOrigin}
          onDismissConversionOrigin={() => setConversionOrigin(null)}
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
              <ManagerMembersNewAdmissionAdmissionPersonalSection register={register} errors={errors} setValue={setValue} watch={watch} branchName={liveBranchName} referrerOptions={referrerOptions} onPhotoFileChange={setPhotoFile} />
              <ManagerMembersNewAdmissionAdmissionEnrollmentSection register={register} errors={errors} setValue={setValue} watch={watch} selectedShifts={selectedShifts} onToggleShift={handleToggleShift} watchedShift={watchedShift} liveShifts={liveShifts} effectiveMonthlyRate={calcResult.effectiveMonthlyShiftFee} floorOptions={floorOptions} seatOptions={seatOptions} lockerOptions={lockerOptions} />
              <ManagerMembersNewAdmissionAdmissionDocumentSection setValue={setValue} watch={watch} onDocumentFileChange={setKycDocFile} />
              <ManagerMembersNewAdmissionAdmissionPaymentSection register={register} errors={errors} setValue={setValue} watch={watch} planOptions={planOptions} effectiveMonthlyRate={calcResult.effectiveMonthlyShiftFee} finalPayable={calcResult.finalPayable} watchedLocker={watchedLocker} couponStatus={couponStatus} couponMessage={couponMessage} appliedCouponCode={appliedCoupon?.code ?? null} onApplyCoupon={() => void handleApplyCoupon()} onClearCoupon={handleClearCoupon} defaultRegistrationFee={liveOptions.pricingRules?.defaultRegistrationFee} defaultSecurityDeposit={liveOptions.pricingRules?.defaultSecurityDeposit} />
            </div>
            <ManagerMembersNewAdmissionAdmissionSummary smartIdPreview="SM-AUTO" plan={watchedPlan} shift={watchedShift} seat={watchedSeat || ''} locker={watchedLocker || ''} baseAmountMinor={baseAmountMinor} discountMinor={summaryDiscountMinor} totalPayableMinor={totalPayableMinor} amountPaidMinor={amountPaidMinor} currency="INR" pricingAvailable={Boolean(calcResult.finalPayable !== undefined && calcResult.grossTenureFee >= 0)} isSubmitting={isSubmitting} canSubmit={!isSubmitting} hasUnsavedChanges={isDirty} breakdown={calcResult.breakdown} />
          </div>
        </form>
      </div>
    </>
  );
}
