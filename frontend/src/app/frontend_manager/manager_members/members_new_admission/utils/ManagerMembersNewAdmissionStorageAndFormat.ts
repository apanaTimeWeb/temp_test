import type { AdmittedStudentInfo } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionSuccessBanner';
import { readBrowserSessionStorageItem, readBrowserStorageItem, writeBrowserSessionStorageItem, writeBrowserStorageItem } from '@/lib/browserStorage';

const INR_RUPEES_FORMATTER = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const formatAdmissionInr = (rupees: number): string => INR_RUPEES_FORMATTER.format(Number.isFinite(rupees) ? rupees : 0);

/** Formats a Date as local YYYY-MM-DD (avoiding UTC day-shift near midnight). */
export function formatAdmissionLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export type NewAdmissionErrorKey =
  | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT'
  | 'RATE_LIMITED' | 'SERVER_ERROR' | 'LOAD_FAILED' | 'SUBMIT_FAILED';

/** Maps backend HTTP status / dotted errorCode to a localized admission error key. */
export function resolveAdmissionErrorKey(statusCode: number | undefined, errorCode: string | undefined, fallback: 'LOAD_FAILED' | 'SUBMIT_FAILED'): NewAdmissionErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (statusCode === 401 || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED';
  if (statusCode === 403 || code.includes('FORBIDDEN')) return 'FORBIDDEN';
  if (statusCode === 404 || code.includes('NOT_FOUND')) return 'NOT_FOUND';
  if (statusCode === 409 || code.includes('CONFLICT')) return 'CONFLICT';
  if (statusCode === 429 || code.includes('RATE_LIMIT')) return 'RATE_LIMITED';
  if (code.includes('DATABASE_UNAVAILABLE') || code.includes('TRANSACTION_FAILED') || (statusCode !== undefined && statusCode >= 500)) return 'SERVER_ERROR';
  return fallback;
}

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextAdmissionIdempotencyKey(ref: { current: { fp: string; key: string } | null }, fp: string, mint: () => string): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}

export interface EnquiryConversionPrefill { name?: string; phone?: string; shift?: string; notes?: string; enquiryId?: string; }

export function consumeEnquiryConversionPrefill(): EnquiryConversionPrefill | null {
  try {
    const raw = readBrowserSessionStorageItem('manager_pending_enquiry_conversion');
    if (!raw.available || !raw.value || !raw.value.trim()) return null;
    const parsed = JSON.parse(raw.value) as EnquiryConversionPrefill;
    writeBrowserSessionStorageItem('manager_pending_enquiry_conversion', '');
    return parsed;
  } catch { return null; }
}

function appendStorageArrayItem(key: string, item: unknown): void {
  const existing = readBrowserStorageItem(key);
  const parsed = existing.available && existing.value ? JSON.parse(existing.value) : [];
  writeBrowserStorageItem(key, JSON.stringify([item, ...(Array.isArray(parsed) ? parsed : [])]));
}

export interface PersistAdmissionInput {
  studentData: AdmittedStudentInfo; generatedSmartId: string; finalPayable: number;
  amountPaidNum: number; balanceDue: number; isPartial: boolean; secDepositNum: number;
  expectedDueDate: string; promiseRemarks?: string; referredBy?: string;
}

export function persistCompletedAdmission(input: PersistAdmissionInput): void {
  if (typeof window === 'undefined') return;
  const { studentData, generatedSmartId, finalPayable, amountPaidNum, balanceDue, isPartial, secDepositNum, expectedDueDate, promiseRemarks, referredBy } = input;
  try {
    appendStorageArrayItem('manager_admitted_students', studentData);
    writeBrowserSessionStorageItem(`admission_student_${generatedSmartId}`, JSON.stringify(studentData));
    window.dispatchEvent(new CustomEvent('manager_member_admitted', { detail: studentData }));

    if (isPartial) {
      const promiseRecord = {
        id: Date.now(), studentName: studentData.fullName, smartId: generatedSmartId, phone: studentData.phone,
        promisedAmount: balanceDue * 100, expectedDate: expectedDueDate,
        daysUntilDue: Math.ceil((new Date(expectedDueDate).getTime() - Date.now()) / (1000 * 3600 * 24)),
        timesChanged: 0, status: 'pending',
        remarks: promiseRemarks?.trim() || `Admission Token Advance: Paid ${formatAdmissionInr(amountPaidNum)} of ${formatAdmissionInr(finalPayable)}. Balance ${formatAdmissionInr(balanceDue)} promised.`,
      };
      appendStorageArrayItem('manager_finance_payment_promises_records', promiseRecord);
      writeBrowserSessionStorageItem('manager_latest_payment_promise', JSON.stringify(promiseRecord));
      window.dispatchEvent(new CustomEvent('manager_payment_promise_created', { detail: promiseRecord }));
    }

    if (secDepositNum > 0) {
      const depositRecord = {
        id: Date.now(), studentName: studentData.fullName, smartId: generatedSmartId, phone: studentData.phone,
        depositAmount: secDepositNum * 100, status: 'held', collectedDate: formatAdmissionLocalIsoDate(),
        collectedBy: 'Front Desk Admission', receiptNumber: `DEP-${generatedSmartId}`,
        notes: `Collected at admission. Plan: ${studentData.plan}, Seat: ${studentData.seat || 'General'}.`,
      };
      appendStorageArrayItem('manager_finance_security_deposits_records', depositRecord);
      window.dispatchEvent(new CustomEvent('manager_security_deposit_collected', { detail: depositRecord }));
    }

    const refBy = referredBy?.trim();
    if (refBy && refBy !== 'Direct Walk-in' && !refBy.toLowerCase().startsWith('direct walk-in')) {
      const newRef = {
        id: `REF-${Date.now().toString().slice(-4)}`, referrer: refBy,
        referred: `${studentData.fullName} (${generatedSmartId})`, date: formatAdmissionLocalIsoDate(),
        status: 'Pending', bonus: formatAdmissionInr(500), method: 'Fee Discount',
      };
      appendStorageArrayItem('manager_members_referral_records', newRef);
      window.dispatchEvent(new CustomEvent('manager_referral_created', { detail: newRef }));
    }
  } catch { /* Storage unavailable fallback */ }
}
