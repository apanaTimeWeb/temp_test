'use client';
// RESPONSIBILITY: Render the members new admission admission form component with dynamic shift & tenure pricing.
import { useTranslations } from 'next-intl';

import {
  fetchManagerNewAdmissionEnquiryPrefill,
  uploadManagerNewAdmissionDocument,
  uploadManagerNewAdmissionPhoto,
} from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.api';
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
import { useManagerMembersNewAdmissionUnsavedChangesGuard } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionUnsavedChangesGuard';
import { buildLiveAdmissionDerivedData } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionLiveOptionsBuilder';
import { formatAdmissionInr, formatAdmissionLocalIsoDate } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ManagerMembersNewAdmissionAdmissionForm() {
  const tManagerUi = useTranslations('manager.manager_new_admission.ui');
  const { confirm, dialog: unsavedConfirmDialog } = useManagerMembersNewAdmissionConfirm();
  const { form } = useManagerNewAdmissionAdmission();
  const [draftFeedback, setDraftFeedback] = useState<string | null>(null);
  const [admittedStudent, setAdmittedStudent] = useState<AdmittedStudentInfo | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [kycDocFile, setKycDocFile] = useState<File | null>(null);

  const { register, watch, setValue, reset, formState: { errors, isDirty, isValid } } = form;
  const router = useRouter();
  const searchParams = useSearchParams();
  useManagerMembersNewAdmissionUnsavedChangesGuard({ isDirty, confirm, router, tManagerUi, replayAnchorOnConfirm: true });

  const [conversionOrigin, setConversionOrigin] = useState<{ enquiryId: string; name: string } | null>(null);
  const { liveBranchName, liveOptions, validateCoupon, submitLiveAdmission, isOptionsError, refetchOptions } = useManagerMembersNewAdmissionLiveData();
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
        if (parsed.notes) {
          setValue('remarks', `Converted from Enquiry: ${parsed.notes}`, { shouldValidate: false, shouldDirty: true });
        }
        setConversionOrigin({ enquiryId: parsed.id, name: parsed.name || urlEnquiryName || 'Enquiry Lead' });
        return;
      }
      if (urlEnquiryName) setValue('fullName', urlEnquiryName, { shouldValidate: true, shouldDirty: false });
      setConversionOrigin({ enquiryId: urlEnquiryId, name: urlEnquiryName || 'Enquiry Lead' });
    });
    return () => {
      cancelled = true;
    };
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
    if (watchedShift.includes('+')) {
      return watchedShift.split('+').map((s) => s.trim().replace(/\(.*\)/, '').trim());
    }
    return [watchedShift.replace(/\(.*\)/, '').trim()].filter(Boolean);
  }, [watchedShift]);

  const handleToggleShift = (shiftId: string) => {
    const nextShifts = selectedShifts.includes(shiftId)
      ? selectedShifts.filter((s) => s !== shiftId)
      : [...selectedShifts, shiftId];
    const consolidated =
      nextShifts.length === 0 ? '' : nextShifts.length === 1 ? nextShifts[0] : `${nextShifts.join(' + ')} (Multi-Shift)`;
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
        manualDiscount: Number(watchedDiscount) || 0,
        registrationFee: Number(watchedRegFee) || 0,
        securityDeposit: Number(watchedSecDeposit) || 0,
      }),
    [liveOptions, watchedFloor, watchedShift, selectedShifts, watchedPlan, watchedSeat, watchedLocker, watchedDiscount, watchedRegFee, watchedSecDeposit],
  );

  const { appliedCoupon, couponStatus, couponMessage, couponDiscountRupees, handleApplyCoupon, handleClearCoupon, resetCouponState } =
    useManagerMembersNewAdmissionCoupon({
      watchedCouponCode: watchedCouponCode ?? '',
      preCouponPayableRupees: baseDerived.calcResult.finalPayable,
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
            manualDiscount: (Number(watchedDiscount) || 0) + couponDiscountRupees,
            registrationFee: Number(watchedRegFee) || 0,
            securityDeposit: Number(watchedSecDeposit) || 0,
          })
        : baseDerived,
    [baseDerived, couponDiscountRupees, liveOptions, watchedFloor, watchedShift, selectedShifts, watchedPlan, watchedSeat, watchedLocker, watchedDiscount, watchedRegFee, watchedSecDeposit],
  );

  useEffect(() => {
    if (!watchedPlan && planOptions.length > 0 && planOptions[0]) {
      setValue('plan', planOptions[0].label, { shouldDirty: false });
    }
  }, [watchedPlan, planOptions, setValue]);

  useEffect(() => {
    if (watchedPaymentType !== 'partial' && calcResult.finalPayable > 0) {
      setValue('amountPaid', String(calcResult.finalPayable), { shouldValidate: true });
    }
  }, [calcResult.finalPayable, watchedPaymentType, setValue]);

  const baseAmountMinor = calcResult.grossTenureFee * 100;
  const discountMinor = (calcResult.tenureDiscountAmount + calcResult.manualDiscountAmount) * 100;
  const totalPayableMinor = calcResult.finalPayable * 100;
  const amountPaidMinor = (Number(watchedAmountPaid) || calcResult.finalPayable) * 100;

  const handleResetAdmission = () => {
    reset();
    resetCouponState();
    setPhotoFile(null);
    setKycDocFile(null);
    setAdmittedStudent(null);
    setDraftFeedback(null);
  };

  const submit = form.handleSubmit(
    async (values) => {
      setIsSubmitting(true);
      const finalPayable = calcResult.finalPayable;
      const amountPaidNum = Number(values.amountPaid) || finalPayable;
      const balanceDue = Math.max(0, finalPayable - amountPaidNum);
      const isPartial = balanceDue > 0;
      const secDepositNum = Number(values.securityDeposit) || 0;
      const expectedDueDate = values.promiseDueDate || formatAdmissionLocalIsoDate(new Date(Date.now() + 7 * 24 * 3600 * 1000));

      const studentData = await submitLiveAdmission(values, {
        selectedShifts,
        finalPayable,
        amountPaidNum,
        balanceDue,
        isPartial,
        expectedDueDate,
        secDepositNum,
        enquiryId: UUID_REGEX.test(conversionOrigin?.enquiryId ?? '') ? conversionOrigin?.enquiryId : undefined,
        couponId: appliedCoupon?.couponId,
        couponCode: appliedCoupon?.code ?? (values.couponCode?.trim() ? values.couponCode.trim().toUpperCase() : undefined),
        discountMinor: discountMinor > 0 ? discountMinor : undefined,
      });
      setIsSubmitting(false);
      if (!studentData) return;
      const uploadWarnings: string[] = [];
      if (studentData.memberId && UUID_REGEX.test(studentData.memberId)) {
        if (photoFile) {
          const photoRes = await uploadManagerNewAdmissionPhoto(studentData.memberId, photoFile);
          if (!photoRes.success) uploadWarnings.push('member photo');
        }
        if (kycDocFile) {
          const primaryDoc = values.documents?.[0];
          const docRes = await uploadManagerNewAdmissionDocument(studentData.memberId, kycDocFile, {
            id: primaryDoc?.id,
            type: primaryDoc?.type,
            number: primaryDoc?.number,
          });
          if (!docRes.success) uploadWarnings.push('KYC document');
        }
      }
      setPhotoFile(null);
      setKycDocFile(null);
      setAdmittedStudent(studentData);
      const baseMsg = isPartial
        ? `Admission registered successfully for ${values.fullName}! Token Advance: ${formatAdmissionInr(amountPaidNum)}, Balance Due: ${formatAdmissionInr(balanceDue)}.`
        : `Admission registered successfully for ${values.fullName}! Assigned Seat: ${values.seat || 'General'}, Shift: ${values.shift}, Plan: ${values.plan}, Mode: ${values.paymentMode}.`;
      setDraftFeedback(uploadWarnings.length > 0 ? `${baseMsg} (Note: failed to upload ${uploadWarnings.join(' and ')}; please retry from profile.)` : baseMsg);
      if (uploadWarnings.length > 0) {
        toast.warning(`Member admitted, but ${uploadWarnings.join(' & ')} upload failed.`, { id: 'new-admission-upload-warning' });
      } else {
        toast.success(`Admission registered for ${values.fullName} (${studentData.smartId})`, { id: 'new-admission-success' });
      }
    },
    (validationErrors) => {
      const firstValidation = Object.values(validationErrors).find((item) => Boolean(item?.message));
      const text =
        typeof firstValidation?.message === 'string' && firstValidation.message.trim()
          ? firstValidation.message
          : 'Please complete all required admission fields highlighted below.';
      toast.error(text, { id: 'new-admission-validation-error' });
    },
  );

  return (
    <>
      {unsavedConfirmDialog}
      <div className="mgr-page w-full max-w-full min-w-0 overflow-x-hidden">
        <ManagerMembersNewAdmissionPageHeader
          tManagerUi={tManagerUi}
          admittedStudent={admittedStudent}
          onResetAdmission={handleResetAdmission}
          draftFeedback={draftFeedback}
          conversionOrigin={conversionOrigin}
          onDismissConversionOrigin={() => setConversionOrigin(null)}
        />

        {isOptionsError ? (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text"
          >
            <span>Failed to load live admission options (plans, shifts, seats, lockers).</span>
            <button
              type="button"
              onClick={() => void refetchOptions()}
              className="min-h-11 rounded-md border border-danger bg-card px-3 py-1 text-xs font-medium text-text-primary hover:bg-surface-hover"
            >
              Retry
            </button>
          </div>
        ) : null}

        <form onSubmit={submit} noValidate className="w-full max-w-full min-w-0">
          <div className="mgr-admission-layout w-full max-w-full min-w-0">
            <div className="mgr-admission-main w-full max-w-full min-w-0">
              <ManagerMembersNewAdmissionAdmissionPersonalSection
                register={register}
                errors={errors}
                setValue={setValue}
                watch={watch}
                branchName={liveBranchName}
                referrerOptions={referrerOptions}
                onPhotoFileChange={setPhotoFile}
              />
              <ManagerMembersNewAdmissionAdmissionEnrollmentSection
                register={register}
                errors={errors}
                setValue={setValue}
                watch={watch}
                selectedShifts={selectedShifts}
                onToggleShift={handleToggleShift}
                watchedShift={watchedShift}
                liveShifts={liveShifts}
                effectiveMonthlyRate={calcResult.effectiveMonthlyShiftFee}
                floorOptions={floorOptions}
                seatOptions={seatOptions}
                lockerOptions={lockerOptions}
              />
              <ManagerMembersNewAdmissionAdmissionDocumentSection
                setValue={setValue}
                watch={watch}
                onDocumentFileChange={setKycDocFile}
              />
              <ManagerMembersNewAdmissionAdmissionPaymentSection
                register={register}
                errors={errors}
                setValue={setValue}
                watch={watch}
                planOptions={planOptions}
                effectiveMonthlyRate={calcResult.effectiveMonthlyShiftFee}
                finalPayable={calcResult.finalPayable}
                watchedLocker={watchedLocker}
                couponStatus={couponStatus}
                couponMessage={couponMessage}
                appliedCouponCode={appliedCoupon?.code ?? null}
                onApplyCoupon={() => void handleApplyCoupon()}
                onClearCoupon={handleClearCoupon}
              />
            </div>
            <ManagerMembersNewAdmissionAdmissionSummary
              smartIdPreview="LIB-NEW"
              plan={watchedPlan}
              shift={watchedShift}
              seat={watchedSeat || ''}
              locker={watchedLocker || ''}
              baseAmountMinor={baseAmountMinor}
              discountMinor={discountMinor}
              totalPayableMinor={totalPayableMinor}
              amountPaidMinor={amountPaidMinor}
              currency="INR"
              pricingAvailable={Boolean(calcResult.finalPayable !== undefined && calcResult.grossTenureFee >= 0)}
              isSubmitting={isSubmitting}
              canSubmit={isValid && !isSubmitting}
              hasUnsavedChanges={isDirty}
              breakdown={calcResult.breakdown}
            />
          </div>
        </form>
      </div>
    </>
  );
}
