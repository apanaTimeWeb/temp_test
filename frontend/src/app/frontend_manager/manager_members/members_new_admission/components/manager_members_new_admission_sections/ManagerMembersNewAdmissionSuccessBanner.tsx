'use client';

import { MANAGER_MEMBERS_NEW_ADMISSION_ROUTES } from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission.url_config';
import { useManagerNewAdmissionDialogFocus } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/ManagerMembersNewAdmissionDialogFocus';
import { normalizeAdmissionWhatsAppPhone } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionMoneyAndPhone';
import { formatAdmissionInr } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { getCurrentUser } from '@/lib/auth';
import { toast } from '@/lib/toast';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { AlertCircle, CheckCircle2, IdCard, MessageSquare, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';

export interface AdmittedStudentInfo {
  memberId?: string;
  fullName: string;
  phone: string;
  smartId: string;
  seat: string;
  shift: string;
  shiftTiming?: string;
  locker?: string;
  lockerRent?: string;
  branchName?: string;
  libraryName?: string;
  plan: string;
  paymentMode: string;
  amountPaid: string;
  totalPayable?: string;
  balanceDue?: string;
  isPartialPayment?: boolean;
  promiseDueDate?: string;
  securityDeposit?: string;
}

interface ManagerMembersNewAdmissionSuccessBannerProps {
  student: AdmittedStudentInfo;
  onReset: () => void;
}

export function ManagerMembersNewAdmissionSuccessBanner({
  student,
  onReset,
}: ManagerMembersNewAdmissionSuccessBannerProps) {
  const [showWhatsAppConfirm, setShowWhatsAppConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const waDialogRef = useRef<HTMLDivElement>(null);
  const resetDialogRef = useRef<HTMLDivElement>(null);
  useManagerNewAdmissionDialogFocus(waDialogRef, () => setShowWhatsAppConfirm(false), showWhatsAppConfirm);
  useManagerNewAdmissionDialogFocus(resetDialogRef, () => setShowResetConfirm(false), showResetConfirm);
  useModalScrollLock(showWhatsAppConfirm || showResetConfirm);
  let cleanPhone = student.phone.replace(/\D/g, '');
  if (cleanPhone.length === 11 && cleanPhone.startsWith('0')) cleanPhone = cleanPhone.slice(1);

  const buildWhatsAppMessage = () => {
    const isPartial = student.isPartialPayment && Number(student.balanceDue) > 0;
    const dueNum = Number(student.balanceDue ?? 0);
    const feePaidNum = Number(student.amountPaid) || 0;
    const depositNum = Number(student.securityDeposit ?? 0) || 0;
    const totalCollectedToday = feePaidNum + depositNum;
    const depositText = depositNum > 0
      ? `• Refundable Security Deposit: ${formatAdmissionInr(depositNum)} (Held securely in student account)\n` +
        `• Total Collected Today (Fee + Deposit): ${formatAdmissionInr(totalCollectedToday)} (${student.paymentMode})\n`
      : '';
    const lockerText = student.locker
      ? `• Locker: ${student.locker}${student.lockerRent && Number(student.lockerRent) > 0 ? ` (${formatAdmissionInr(Number(student.lockerRent))}/mo)` : ''}\n`
      : '';
    const shiftLine = student.shiftTiming ? `${student.shift} (${student.shiftTiming})` : student.shift;
    const totalNum = Number(student.totalPayable) || (feePaidNum + Math.max(0, dueNum));
    const paymentBreakdown = isPartial
      ? `• Total Fees: ${formatAdmissionInr(totalNum)}\n` +
        `• Fee Paid Today (Token): ${formatAdmissionInr(feePaidNum)} (${student.paymentMode})\n` +
        `• Balance Due: ${formatAdmissionInr(dueNum)}${student.promiseDueDate ? ` (Promised Due Date: ${student.promiseDueDate})` : ''}\n`
      : `• Total Fees: ${formatAdmissionInr(totalNum)}\n` +
        `• ${depositNum > 0 ? 'Fee Paid' : 'Amount Paid'}: ${formatAdmissionInr(feePaidNum)} (${student.paymentMode})\n` +
        `• Balance Due: ₹0 (Paid in Full)\n`;
    const sessionUser = getCurrentUser('manager');
    const orgLabel = student.libraryName?.trim() || sessionUser?.libraryName?.trim() || student.branchName?.trim() || sessionUser?.branchName?.trim() || 'Our Library';
    return (
      `Hello ${student.fullName}, welcome to ${orgLabel}! 🎓\n\n` +
      `Your admission is successfully confirmed:\n` +
      `• Smart ID: ${student.smartId}\n` +
      (student.branchName ? `• Branch: ${student.branchName}\n` : '') +
      `• Assigned Seat: ${student.seat || '—'}\n` +
      `• Shift: ${shiftLine}\n` +
      lockerText +
      `• Plan: ${student.plan === '__MANUAL__' ? 'Manual' : student.plan}\n` +
      paymentBreakdown +
      depositText +
      `\nYour digital ID card has been generated. Please keep these details handy during your library visits.\n\n` +
      `— ${orgLabel} Administration`
    );
  };

  const handleConfirmSendWhatsApp = () => {
    setShowWhatsAppConfirm(false);
    if (!cleanPhone || cleanPhone.length < 7) {
      toast.error('Cannot open WhatsApp: valid phone number is missing.', { id: 'admission-wa-missing-phone' });
      return;
    }
    const rawMessage = buildWhatsAppMessage();
    const text = encodeURIComponent(rawMessage);

    const targetPhone = normalizeAdmissionWhatsAppPhone(cleanPhone);
    if (!targetPhone) {
      toast.error(`Valid phone number missing for ${student.fullName}.`, { id: 'admission-wa-invalid' });
      return;
    }
    const url = `https://wa.me/${targetPhone}?text=${text}`;
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) {
      popup.opener = null;
    }
    recordManualWhatsappDispatch({
      recipientPhone: targetPhone,
      messageContent: rawMessage,
      messageType: 'welcome',
      memberId: student.memberId,
    });
    toast.success(`WhatsApp message opened for ${student.fullName} (+${targetPhone})`, { id: 'admission-wa-success' });
  };

  const handleConfirmReset = () => {
    setShowResetConfirm(false);
    onReset();
  };

  return (
    <>
      <div
        className="mt-4 p-5 rounded-2xl bg-success-bg border border-success text-card-foreground shadow-sm motion-safe:animate-in fade-in slide-in-from-top-2 space-y-3"
        role="status"
        data-testid="manager-admission-success-banner"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface border border-success text-success-text flex items-center justify-center shrink-0 mt-0.5">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <h3 className="text-base font-bold text-text-primary">
                Admission Registered Successfully for {student.fullName}!
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Smart ID: <strong className="text-text-primary font-mono">{student.smartId}</strong> • Seat: <strong className="text-text-primary">{student.seat || '—'}</strong> • Shift: <strong className="text-text-primary">{student.shift}</strong> • Plan: <strong className="text-text-primary">{student.plan === '__MANUAL__' ? 'Manual' : student.plan}</strong>
              </p>
              <div className="flex items-center gap-1.5 mt-1.5 text-xs font-semibold text-success-text">
                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                <span>Saved in PostgreSQL. Share welcome slip &amp; Digital ID manually via WhatsApp below.</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* BUG-18 & BUG-19: Confirmation before WhatsApp with PII & accessible label */}
            <button
              type="button"
              disabled={!cleanPhone || cleanPhone.length < 7}
              onClick={() => setShowWhatsAppConfirm(true)}
              aria-label="Send Welcome and ID Card via WhatsApp to student"
              className="flex-1 sm:flex-initial min-h-11 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-sm motion-safe:transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              title={cleanPhone && cleanPhone.length >= 7 ? 'Share ID Card via WhatsApp Web (Manual)' : 'Phone number missing'}
            >
              <MessageSquare size={15} />
              <span>Share via WhatsApp</span>
            </button>

            {/* BUG-21: Avoid passing PII (phone, name) in query parameters */}
            <Link
              href={MANAGER_MEMBERS_NEW_ADMISSION_ROUTES.ID_CARD_FOR_STUDENT(student.smartId)}
              aria-label="View digital ID card for student"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-surface border border-border text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
            >
              <IdCard size={15} />
              <span>View ID Card</span>
            </Link>

            {/* BUG-20: Confirmation before resetting/clearing admission state */}
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              aria-label="Start new admission for another student"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            >
              <UserPlus size={14} />
              <span>Admit Another</span>
            </button>
          </div>
        </div>

        {/* Partial Payment / Auto Payment Promise Notification */}
        {student.isPartialPayment && Number(student.balanceDue) > 0 && (
          <div className="p-3 rounded-xl bg-warning-bg border border-warning flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-warning-text">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-warning-text shrink-0" />
              <span>
                Token advance of <strong>{formatAdmissionInr(Number(student.amountPaid))}</strong> received. Balance of <strong>{formatAdmissionInr(Number(student.balanceDue))}</strong> auto-scheduled in Payment Promises for <strong>{student.promiseDueDate || '7 days'}</strong>.
              </span>
            </div>
            <Link
              href={MANAGER_MEMBERS_NEW_ADMISSION_ROUTES.PAYMENT_PROMISES_FOR_STUDENT(student.smartId)}
              className="inline-flex items-center gap-1 font-bold text-warning-text hover:opacity-80 underline shrink-0"
            >
              View in Payment Promises →
            </Link>
          </div>
        )}

        {/* Refundable Security Deposit Tag */}
        {student.securityDeposit && Number(student.securityDeposit) > 0 && (
          <div className="text-xs text-primary-text flex items-center gap-2 px-1">
            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
            <span>
              Refundable Security Deposit of <strong>{formatAdmissionInr(Number(student.securityDeposit))}</strong> recorded in Security Deposits ledger.
            </span>
          </div>
        )}
      </div>

      {/* WhatsApp Confirmation Dialog (BUG-18) */}
      {showWhatsAppConfirm && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4" role="dialog" aria-modal="true" aria-labelledby="wa-confirm-title">
          <div ref={waDialogRef} tabIndex={-1} className="w-full max-w-md rounded-2xl bg-overlay border border-border p-6 shadow-dialog space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center text-primary-text">
                <MessageSquare size={20} />
              </div>
              <div>
                <h4 id="wa-confirm-title" className="text-base font-bold text-text-primary">Confirm WhatsApp Dispatch</h4>
                <p className="text-xs text-text-secondary">Verify recipient before sending admission credentials.</p>
              </div>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Are you sure you want to send the digital admission bill and ID card (Free WhatsApp Web) to{' '}
              <strong className="text-text-primary">{student.fullName}</strong> at{' '}
              <strong className="text-text-primary font-mono">{normalizeAdmissionWhatsAppPhone(cleanPhone) ? `+${normalizeAdmissionWhatsAppPhone(cleanPhone)}` : cleanPhone || '—'}</strong>?
            </p>
            <pre data-testid="admission-wa-bill-preview" className="max-h-52 overflow-y-auto whitespace-pre-wrap rounded-xl border border-border bg-surface p-3 text-xs font-sans text-text-primary leading-relaxed">
              {buildWhatsAppMessage()}
            </pre>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowWhatsAppConfirm(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-border bg-card text-text-primary hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSendWhatsApp}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-success hover:opacity-90 text-on-success shadow-sm"
              >
                Send via WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Dialog (BUG-20) */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4" role="dialog" aria-modal="true" aria-labelledby="reset-confirm-title">
          <div ref={resetDialogRef} tabIndex={-1} className="w-full max-w-md rounded-2xl bg-overlay border border-border p-6 shadow-dialog space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-surface border border-warning text-warning-text flex items-center justify-center">
                <AlertCircle size={20} />
              </div>
              <div>
                <h4 id="reset-confirm-title" className="text-base font-bold text-text-primary">Admit Another Student?</h4>
                <p className="text-xs text-text-secondary">Clear current admission confirmation.</p>
              </div>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Have you noted or shared the assigned Smart ID (<strong className="text-text-primary font-mono">{student.smartId}</strong>)? Resetting will clear this confirmation banner and prepare the form for a new student.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-border bg-card text-text-primary hover:bg-surface"
              >
                Stay Here
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-primary hover:bg-primary-hover text-on-primary shadow-sm"
              >
                Yes, Admit Another
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
