'use client';
// DATA FLOW: Renewals page -> useManagerFinanceRenewalsActions -> finance_renewals.api -> backend.

import { autoReleaseManagerRenewalSeats, releaseManagerRenewalSeat, renewManagerStudentSubscription, sendManagerRenewalReminder } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { MANAGER_FINANCE_RENEWALS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.query_keys';
import type { RenewalRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsBulkWhatsAppModal';
import type { RenewalCheckoutSubmission } from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsCheckoutModal';
import { formatRenewalMinorInr, openRenewalWhatsAppReminder } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsActionHelpers';
import { resolveRenewalsErrorKey, type RenewalsErrorMessageKey } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

type ActionErrorCode = 'RENEW_FAILED' | 'REMINDER_FAILED' | 'RELEASE_SEAT_FAILED' | 'AUTO_RELEASE_FAILED';
class RenewalActionError extends Error {
  constructor(public readonly code: RenewalsErrorMessageKey, public readonly safeMessage?: string) { super(safeMessage || code); this.name = 'RenewalActionError'; }
}
interface UseRenewalsActionsParams<T extends RenewalRecord> {
  renewalsList: T[];
  setRenewalsList: React.Dispatch<React.SetStateAction<T[]>>;
  pastGraceList: T[];
  confirm: (msg: string, cancelText: string, okText: string) => Promise<boolean>;
  setFeedbackMsg: (msg: string | null) => void;
  refreshRenewals?: () => Promise<void>;
  tManagerUi: (key: string) => string;
  onFineSettled?: () => void;
}
/** Coordinates idempotent renewal, reminder, and seat-release mutations for finance_renewals. */
export function useManagerFinanceRenewalsActions<T extends RenewalRecord>({
  renewalsList, pastGraceList, confirm, setFeedbackMsg, refreshRenewals, tManagerUi, onFineSettled,
}: UseRenewalsActionsParams<T>) {
  const tErrors = useTranslations('manager.manager_renewals.errors');
  const queryClient = useQueryClient();
  const renewKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const reminderKeyRef = useRef<{ id: string; key: string } | null>(null);
  const releaseKeyRef = useRef<{ id: string; key: string } | null>(null);
  const autoReleaseKeyRef = useRef<string | null>(null);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_RENEWALS_QUERY_KEYS.all }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'subscriptions'] }),
      queryClient.invalidateQueries({ queryKey: ['manager_dashboard_overview'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'collect_fee'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'seats_shifts_lockers', 'seats_matrix'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'seats_shifts_lockers', 'seats_history'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'fines_payments'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'members'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'accounting', 'daily_settlement'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'finance'] }),
    ]);
    if (refreshRenewals) await refreshRenewals();
  };
  const fail = (tag: string, code: ActionErrorCode, res: { statusCode: number; errorCode: string; message?: string; requestId: string }) => {
    logger.warn(tag, { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
    const key = resolveRenewalsErrorKey(res.statusCode, res.errorCode, code);
    const fallback = tErrors(key);
    const msg = res.statusCode >= StatusCodes.BAD_REQUEST && res.statusCode < StatusCodes.INTERNAL_SERVER_ERROR && res.statusCode !== StatusCodes.UNAUTHORIZED && res.errorCode !== 'INVALID_RESPONSE_SCHEMA'
      ? resolveSafeApiErrorMessage(res.message, res.statusCode, fallback)
      : fallback;
    return new RenewalActionError(key, msg);
  };
  const reportError = (err: unknown, fallback: ActionErrorCode, toastId: string, setNotice = true) => {
    const msg = err instanceof RenewalActionError ? (err.safeMessage ?? tErrors(err.code)) : tErrors(fallback);
    toast.error(msg, { id: toastId });
    if (setNotice) setFeedbackMsg(msg);
  };
  const renewMutation = useMutation({
    mutationFn: async (v: RenewalCheckoutSubmission & { idempotencyKey: string }) => {
      const res = await renewManagerStudentSubscription(
        v.id,
        {
          ...(v.manualMode ? { manualMode: true, durationDays: v.durationDays } : { planId: v.planId }),
          amountPaidMinor: v.amountPaidMinor,
          discountMinor: v.discountMinor,
          ...(v.couponCode ? { couponCode: v.couponCode } : {}),
          paymentMode: v.paymentMode,
          remark: v.remark,
          ...(v.fineIds?.length ? { fineIds: v.fineIds } : {}),
        },
        v.idempotencyKey,
      );
      if (!res.success) throw fail('manager_renewals.renew_failed', 'RENEW_FAILED', res);
      return res.data;
    },
    onSuccess: async (_d, vars) => { renewKeyRef.current = null; if (vars.fineIds?.length) onFineSettled?.(); await invalidate(); },
  });
  const reminderMutation = useMutation({
    mutationFn: async (v: { id: string; idempotencyKey: string }) => {
      const res = await sendManagerRenewalReminder(v.id, v.idempotencyKey);
      if (!res.success) throw fail('manager_renewals.reminder_failed', 'REMINDER_FAILED', res);
      return res.data;
    },
    onSuccess: () => { reminderKeyRef.current = null; },
  });
  const releaseSeatMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!releaseKeyRef.current || releaseKeyRef.current.id !== id) releaseKeyRef.current = { id, key: createIdempotencyKey() };
      const res = await releaseManagerRenewalSeat(id, releaseKeyRef.current.key);
      if (!res.success) throw fail('manager_renewals.release_seat_failed', 'RELEASE_SEAT_FAILED', res);
      return res.data;
    },
    onSuccess: async () => { releaseKeyRef.current = null; await invalidate(); },
  });
  const autoReleaseMutation = useMutation({
    mutationFn: async () => {
      if (!autoReleaseKeyRef.current) autoReleaseKeyRef.current = createIdempotencyKey();
      const res = await autoReleaseManagerRenewalSeats(autoReleaseKeyRef.current);
      if (!res.success) throw fail('manager_renewals.auto_release_failed', 'AUTO_RELEASE_FAILED', res);
      return res.data;
    },
    onSuccess: async () => { autoReleaseKeyRef.current = null; await invalidate(); },
  });
  const handleAutoReleaseSeats = async () => {
    const count = pastGraceList.length;
    if (count === 0) return;
    if (!(await confirm(`Release ${count} seats overdue by > 3 days? These seats will become vacant immediately for new admissions.`, tManagerUi('cancel') || 'Cancel', `Release ${count} Seats`))) return;
    try {
      const result = await autoReleaseMutation.mutateAsync();
      setFeedbackMsg(`Successfully released ${result.releasedCount || count} seats past 3-day grace period.`);
    } catch (err) { reportError(err, 'AUTO_RELEASE_FAILED', 'renewals-auto-release-error'); }
  };
  const handleReleaseSingleSeat = async (id: number | string, studentName: string) => {
    if (!(await confirm(`Release seat for ${studentName} (overdue > 3 days)? This will mark their seat as vacant.`, tManagerUi('cancel') || 'Cancel', 'Release Seat'))) return;
    try {
      await releaseSeatMutation.mutateAsync(String(id));
      setFeedbackMsg(`Seat for ${studentName} successfully vacated and released.`);
    } catch (err) { reportError(err, 'RELEASE_SEAT_FAILED', 'renewals-release-seat-error'); }
  };
  const submitRenewalCheckout = async (payload: RenewalCheckoutSubmission): Promise<boolean> => {
    const fp = `${payload.id}|${payload.manualMode ? 'MANUAL' : (payload.planId ?? '')}|${payload.durationDays ?? ''}|${payload.amountPaidMinor}|${payload.discountMinor}|${payload.couponCode ?? ''}|${payload.paymentMode}|${payload.fineIds?.join(',') ?? ''}|${payload.remark ?? ''}`;
    if (renewKeyRef.current?.fp !== fp) renewKeyRef.current = { fp, key: createIdempotencyKey() };
    try {
      const result = await renewMutation.mutateAsync({ ...payload, idempotencyKey: renewKeyRef.current.key });
      setFeedbackMsg(`Subscription renewed for ${payload.studentName} through ${result.newExpiryDate} (Receipt ${result.receiptNumber}).`);
      return true;
    } catch (err) { reportError(err, 'RENEW_FAILED', 'renewals-renew-error'); return false; }
  };
  const handleRemindStudent = async (studentName: string) => {
    const student = renewalsList.find((r) => r.studentName === studentName);
    if (!student) return;
    const sessionUser = getCurrentUser('manager');
    const libName = sessionUser?.libraryName?.trim();
    const branchName = sessionUser?.branchName?.trim();
    const orgLabel = libName && branchName && libName.toLowerCase() !== branchName.toLowerCase()
      ? `${libName} (${branchName})`
      : libName || branchName || 'Library';
    const msgText = `Hello ${student.studentName}, your ${orgLabel} subscription (${student.smartId} • ${student.plan}) ${student.daysLeft < 0 ? `expired ${Math.abs(student.daysLeft)} days ago` : `expires in ${student.daysLeft} days`}. Amount due: ${formatRenewalMinorInr(student.due)}. Please renew to maintain your seat access. — ${orgLabel}`;
    const wa = openRenewalWhatsAppReminder((student as { phone?: string }).phone, msgText);
    if (!wa.ok) {
      setFeedbackMsg(wa.reason === 'popup_blocked' ? tManagerUi('whatsapp_popup_blocked') : tManagerUi('whatsapp_invalid_phone'));
      return;
    }
    const idStr = String(student.id);
    if (!reminderKeyRef.current || reminderKeyRef.current.id !== idStr) reminderKeyRef.current = { id: idStr, key: createIdempotencyKey() };
    try {
      await reminderMutation.mutateAsync({ id: idStr, idempotencyKey: reminderKeyRef.current.key });
      setFeedbackMsg(`Renewal WhatsApp message opened for ${studentName}.`);
    } catch (err) { reportError(err, 'REMINDER_FAILED', 'renewals-reminder-error', false); }
  };
  return {
    handleAutoReleaseSeats, handleReleaseSingleSeat, submitRenewalCheckout, handleRemindStudent,
    isRenewing: renewMutation.isPending, isSendingReminder: reminderMutation.isPending,
  };
}
