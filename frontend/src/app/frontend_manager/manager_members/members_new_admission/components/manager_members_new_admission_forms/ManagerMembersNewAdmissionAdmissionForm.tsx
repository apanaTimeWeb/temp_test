'use client';
// RESPONSIBILITY: Render the members new admission admission form component with dynamic shift & tenure pricing.
import { useTranslations } from 'next-intl';

import { ManagerMembersNewAdmissionPageHeader } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_forms/ManagerMembersNewAdmissionPageHeader';
import { ManagerMembersNewAdmissionAdmissionDocumentSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionDocumentSection';
import { ManagerMembersNewAdmissionAdmissionEnrollmentSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionEnrollmentSection';
import { ManagerMembersNewAdmissionAdmissionPaymentSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionPaymentSection';
import { ManagerMembersNewAdmissionAdmissionPersonalSection } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionPersonalSection';
import { ManagerMembersNewAdmissionAdmissionSummary } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionAdmissionSummary';
import type { AdmittedStudentInfo } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionSuccessBanner';
import { useManagerNewAdmissionAdmission } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionAdmission';
import { useManagerMembersNewAdmissionConfirm } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionConfirm';
import { useManagerMembersNewAdmissionUnsavedChangesGuard } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionUnsavedChangesGuard';
import { consumeEnquiryConversionPrefill, formatAdmissionInr, persistCompletedAdmission } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import type { DynamicPlanOption } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import { useManagerMembersNewAdmissionLiveData } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import type { LibraryPricingConfig } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';
import { calculateAdmissionFee } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingEngine';
import { getLibraryPricingConfig } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingStorage';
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

  const [pricingConfig, setPricingConfig] = useState<LibraryPricingConfig>(() => getLibraryPricingConfig());
  const { register, watch, setValue, reset, formState: { errors, isDirty, isValid } } = form;
  const router = useRouter();
  const searchParams = useSearchParams();
  useManagerMembersNewAdmissionUnsavedChangesGuard({ isDirty, confirm, router, tManagerUi, replayAnchorOnConfirm: true });

  const [conversionOrigin, setConversionOrigin] = useState<{ enquiryId: string; name: string } | null>(null);
  const { liveOptions, submitLiveAdmission, isOptionsError, refetchOptions } = useManagerMembersNewAdmissionLiveData();
  const seatOptions = useMemo(
    () =>
      liveOptions.availableSeats.map((seat) => ({
        value: seat.seatCode,
        label: seat.seatCode,
        badge: 'Available',
      })),
    [liveOptions.availableSeats],
  );
  const lockerOptions = useMemo(
    () => [
      { value: '', label: 'No Locker Required' },
      ...liveOptions.availableLockers.map((locker) => ({
        value: locker.lockerCode,
        label: locker.lockerCode,
        badge: 'Available',
      })),
    ],
    [liveOptions.availableLockers],
  );
  const urlEnquiryId = searchParams.get('enquiryId')?.trim() || '';
  const urlEnquiryName = searchParams.get('name')?.trim() || '';

  useEffect(() => {
    const parsed = consumeEnquiryConversionPrefill();
    if (parsed) {
      if (parsed.name) setValue('fullName', parsed.name, { shouldValidate: true, shouldDirty: true });
      if (parsed.phone) setValue('phone', parsed.phone, { shouldValidate: true, shouldDirty: true });
      if (parsed.shift && parsed.shift !== 'Not specified') {
        setValue('shift', parsed.shift, { shouldValidate: true, shouldDirty: true });
      }
      if (parsed.notes) {
        setValue('remarks', `Converted from Enquiry: ${parsed.notes}`, { shouldValidate: false, shouldDirty: true });
      }
      setConversionOrigin({ enquiryId: parsed.enquiryId || urlEnquiryId || 'ENQ', name: parsed.name || urlEnquiryName || 'Candidate' });
      return;
    }
    if (urlEnquiryId) {
      if (urlEnquiryName) setValue('fullName', urlEnquiryName, { shouldValidate: true, shouldDirty: false });
      setConversionOrigin({ enquiryId: urlEnquiryId, name: urlEnquiryName || 'Enquiry Lead' });
    }
  }, [setValue, urlEnquiryId, urlEnquiryName]);

  useEffect(() => {
    const handlePriceUpdate = () => setPricingConfig(getLibraryPricingConfig());
    window.addEventListener('library_pricing_updated', handlePriceUpdate);
    return () => window.removeEventListener('library_pricing_updated', handlePriceUpdate);
  }, []);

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

  const selectedShifts = useMemo(() => {
    if (!watchedShift) return [];
    if (watchedShift.includes('+')) {
      return watchedShift.split('+').map(s => s.trim().replace(/\(.*\)/, '').trim());
    }
    return [watchedShift.replace(/\(.*\)/, '').trim()].filter(Boolean);
  }, [watchedShift]);

  const handleToggleShift = (shiftId: string) => {
    let nextShifts: string[];
    if (shiftId === 'Full Day') {
      nextShifts = selectedShifts.includes('Full Day') ? [] : ['Full Day'];
    } else {
      const filtered = selectedShifts.filter((s) => s !== 'Full Day');
      if (filtered.includes(shiftId)) {
        nextShifts = filtered.filter((s) => s !== shiftId);
      } else {
        nextShifts = [...filtered, shiftId];
      }
    }
    const consolidated =
      nextShifts.length === 0
        ? ''
        : nextShifts.length === 1
          ? nextShifts[0]
          : `${nextShifts.join(' + ')} (Multi-Shift)`;

    setValue('shift', consolidated, { shouldValidate: true, shouldDirty: true });
  };

  // Compute dynamic plan options based on chosen shifts
  const planOptions: DynamicPlanOption[] = useMemo(() => {
    const activeShifts = selectedShifts.length > 0 ? selectedShifts : ['Morning'];
    return pricingConfig.durationTiers.map((tier) => {
      const calc = calculateAdmissionFee({ selectedShifts: activeShifts, planDurationKey: tier.id, floor: watchedFloor, hasLocker: Boolean(watchedLocker), manualDiscount: 0 }, pricingConfig);
      const savings = calc.tenureDiscountAmount > 0 ? `Save ${formatAdmissionInr(calc.tenureDiscountAmount)} • ${tier.discountPercent}% Off` : undefined;
      return { id: tier.id, label: tier.name, months: tier.months, totalAmount: calc.finalPayable, savingsText: savings };
    });
  }, [pricingConfig, selectedShifts, watchedFloor, watchedLocker]);

  // Compute active calculation for the current form state
  const calcResult = useMemo(
    () => calculateAdmissionFee(
      { selectedShifts, planDurationKey: watchedPlan || '1_month', floor: watchedFloor, hasLocker: Boolean(watchedLocker), manualDiscount: Number(watchedDiscount) || 0, registrationFee: Number(watchedRegFee) || 0, securityDeposit: Number(watchedSecDeposit) || 0 },
      pricingConfig,
    ),
    [selectedShifts, watchedPlan, watchedFloor, watchedLocker, watchedDiscount, watchedRegFee, watchedSecDeposit, pricingConfig],
  );

  // Sync default plan and auto-fill amountPaid
  useEffect(() => {
    if (!watchedPlan && planOptions.length > 0) {
      const firstOption = planOptions[0];
      if (firstOption) {
        setValue('plan', firstOption.label, { shouldDirty: false });
      }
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
    setAdmittedStudent(null);
    setDraftFeedback(null);
  };

  const submit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    const finalPayable = calcResult.finalPayable;
    const amountPaidNum = Number(values.amountPaid) || finalPayable;
    const balanceDue = Math.max(0, finalPayable - amountPaidNum);
    const isPartial = balanceDue > 0;
    const secDepositNum = Number(values.securityDeposit) || 0;
    const expectedDueDate = values.promiseDueDate || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 10);

    const studentData = await submitLiveAdmission(values, {
      selectedShifts,
      finalPayable,
      amountPaidNum,
      balanceDue,
      isPartial,
      expectedDueDate,
      secDepositNum,
      enquiryId: UUID_REGEX.test(conversionOrigin?.enquiryId ?? '') ? conversionOrigin?.enquiryId : undefined,
    });
    setIsSubmitting(false);
    if (!studentData) return;
    setAdmittedStudent(studentData);
    setDraftFeedback(
      isPartial
        ? `Admission registered successfully for ${values.fullName}! Token Advance: ${formatAdmissionInr(amountPaidNum)}, Balance Due: ${formatAdmissionInr(balanceDue)}.`
        : `Admission registered successfully for ${values.fullName}! Assigned Seat: ${values.seat || 'General'}, Shift: ${values.shift}, Plan: ${values.plan}, Mode: ${values.paymentMode}.`
    );
    toast.success(`Admission registered for ${values.fullName} (${studentData.smartId})`, { id: 'new-admission-success' });
  });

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
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <span>Failed to load live admission options (plans, shifts, seats, lockers).</span>
            <button
              type="button"
              onClick={() => void refetchOptions()}
              className="rounded-md border border-destructive/40 bg-background px-3 py-1 text-xs font-medium text-foreground hover:bg-muted"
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
              />
              <ManagerMembersNewAdmissionAdmissionEnrollmentSection
                register={register}
                errors={errors}
                setValue={setValue}
                watch={watch}
                selectedShifts={selectedShifts}
                onToggleShift={handleToggleShift}
                watchedShift={watchedShift}
                seatOptions={seatOptions}
                lockerOptions={lockerOptions}
              />
              {/* BUG-14: Pass setValue and watch for RHF KYC document integration */}
              <ManagerMembersNewAdmissionAdmissionDocumentSection setValue={setValue} watch={watch} />
              <ManagerMembersNewAdmissionAdmissionPaymentSection
                register={register}
                errors={errors}
                setValue={setValue}
                watch={watch}
                planOptions={planOptions}
                effectiveMonthlyRate={calcResult.effectiveMonthlyShiftFee}
                finalPayable={calcResult.finalPayable}
                watchedLocker={watchedLocker}
              />
            </div>
            <ManagerMembersNewAdmissionAdmissionSummary
              smartIdPreview="LIB-NEW" plan={watchedPlan} shift={watchedShift} seat={watchedSeat || ''} locker={watchedLocker || ''}
              baseAmountMinor={baseAmountMinor} discountMinor={discountMinor} totalPayableMinor={totalPayableMinor} amountPaidMinor={amountPaidMinor}
              currency="INR" pricingAvailable={Boolean(calcResult.finalPayable !== undefined && calcResult.grossTenureFee >= 0)}
              isSubmitting={isSubmitting} canSubmit={isValid && !isSubmitting} hasUnsavedChanges={isDirty} breakdown={calcResult.breakdown}
            />
          </div>
        </form>
      </div>
    </>
  );
}
