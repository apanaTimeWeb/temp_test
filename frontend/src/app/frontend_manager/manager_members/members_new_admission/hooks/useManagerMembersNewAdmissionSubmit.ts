'use client';

// RESPONSIBILITY: Encapsulate admission submit flow, photo/KYC upload warnings, and fee parsing (keeps AdmissionForm <= 300L).
import {
  uploadManagerNewAdmissionDocument,
  uploadManagerNewAdmissionPhoto,
} from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.api';
import type { AdmittedStudentInfo } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionSuccessBanner';
import type { AppliedAdmissionCoupon } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionCoupon';
import type { ManagerMembersNewAdmissionAdmissionFormValues } from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionAdmissionSchema';
import type { LiveAdmissionSubmitParams } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPayloadBuilder';
import { formatAdmissionInr, formatAdmissionLocalIsoDate, nextAdmissionIdempotencyKey } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useCallback, useRef, useState } from 'react';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseAdmissionAmountInput(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw === null || String(raw).trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function useManagerMembersNewAdmissionSubmit(params: {
  selectedShifts: string[];
  finalPayable: number;
  discountMinor: number;
  appliedCoupon: AppliedAdmissionCoupon | null;
  conversionOrigin: { enquiryId: string; name: string } | null;
  maxManualDiscount?: number;
  photoFile: File | null;
  kycDocFile: File | null;
  submitLiveAdmission: (values: ManagerMembersNewAdmissionAdmissionFormValues, submitParams: LiveAdmissionSubmitParams) => Promise<AdmittedStudentInfo | null>;
  onSuccess: (student: AdmittedStudentInfo, feedback: string) => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const photoKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const docKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const runSubmit = useCallback(
    async (values: ManagerMembersNewAdmissionAdmissionFormValues) => {
      setIsSubmitting(true);
      try {
        const finalPayable = params.finalPayable;
        const amountPaidNum = parseAdmissionAmountInput(values.amountPaid, finalPayable);
        const balanceDue = Number(Math.max(0, finalPayable - amountPaidNum).toFixed(2));
        const isPartial = balanceDue > 0;
        const secDepositNum = parseAdmissionAmountInput(values.securityDeposit, 0);
        const registrationFeeNum = parseAdmissionAmountInput(values.registrationFee, 0);
        const rawManualDiscountNum = parseAdmissionAmountInput(values.manualDiscount, 0);
        const manualDiscountNum = typeof params.maxManualDiscount === 'number'
          ? Math.min(rawManualDiscountNum, Math.max(0, params.maxManualDiscount))
          : rawManualDiscountNum;
        const expectedDueDate = isPartial
          ? (values.promiseDueDate || formatAdmissionLocalIsoDate(new Date(Date.now() + 7 * 24 * 3600 * 1000)))
          : '';

        const studentData = await params.submitLiveAdmission(values, {
          selectedShifts: params.selectedShifts,
          finalPayable,
          amountPaidNum,
          balanceDue,
          isPartial,
          expectedDueDate,
          secDepositNum,
          registrationFeeNum,
          manualDiscountNum,
          enquiryId: UUID_REGEX.test(params.conversionOrigin?.enquiryId ?? '') ? params.conversionOrigin?.enquiryId : undefined,
          couponId: params.appliedCoupon?.couponId,
          couponCode: params.appliedCoupon?.code ?? (values.couponCode?.trim() ? values.couponCode.trim().toUpperCase() : undefined),
          discountMinor: params.discountMinor > 0 ? Math.round(params.discountMinor) : undefined,
        });
        if (!studentData) return;

        const uploadWarnings: string[] = [];
        if (studentData.memberId && UUID_REGEX.test(studentData.memberId)) {
          if (params.photoFile) {
            const photoFp = `${studentData.memberId}:${params.photoFile.name}:${params.photoFile.size}:${params.photoFile.lastModified}`;
            const photoKey = nextAdmissionIdempotencyKey(photoKeyRef, photoFp, createIdempotencyKey);
            const photoRes = await uploadManagerNewAdmissionPhoto(studentData.memberId, params.photoFile, photoKey);
            if (!photoRes.success) uploadWarnings.push('member photo');
            else photoKeyRef.current = null;
          }
          if (params.kycDocFile) {
            const primaryDoc = values.documents?.[0];
            const docFp = `${studentData.memberId}:${params.kycDocFile.name}:${params.kycDocFile.size}:${params.kycDocFile.lastModified}:${primaryDoc?.id ?? ''}:${primaryDoc?.type ?? ''}:${primaryDoc?.number ?? ''}`;
            const docKey = nextAdmissionIdempotencyKey(docKeyRef, docFp, createIdempotencyKey);
            const docRes = await uploadManagerNewAdmissionDocument(studentData.memberId, params.kycDocFile, {
              id: primaryDoc?.id,
              type: primaryDoc?.type,
              number: primaryDoc?.number,
            }, docKey);
            if (!docRes.success) uploadWarnings.push('KYC document');
            else docKeyRef.current = null;
          }
        }
        const planLabel = values.plan && values.plan !== '__MANUAL__' ? values.plan : `Manual (${values.durationDays || '30'}d)`;
        const baseMsg = isPartial
          ? `Admission registered for ${values.fullName}. Token: ${formatAdmissionInr(amountPaidNum)}, Balance Due: ${formatAdmissionInr(balanceDue)}.`
          : `Admission registered for ${values.fullName}. Seat: ${values.seat || 'General'}, Shift: ${values.shift}, Plan: ${planLabel}, Mode: ${values.paymentMode}.`;
        const fullMsg = uploadWarnings.length > 0 ? `${baseMsg} (Upload failed for ${uploadWarnings.join(' & ')}; retry from profile.)` : baseMsg;
        params.onSuccess(studentData, fullMsg);
        if (uploadWarnings.length > 0) {
          toast.warning(`Member admitted, but ${uploadWarnings.join(' & ')} upload failed.`, { id: 'new-admission-upload-warning' });
        } else {
          toast.success(`Admission registered for ${values.fullName} (${studentData.smartId})`, { id: 'new-admission-success' });
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [params],
  );

  return { isSubmitting, runSubmit };
}
