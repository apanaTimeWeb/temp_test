'use client';
// DATA FLOW: Renewals page -> useManagerFinanceRenewalsActions -> finance_renewals.api -> backend.

import { autoReleaseManagerRenewalSeats, releaseManagerRenewalSeat, renewManagerStudentSubscription, sendManagerRenewalReminder } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { MANAGER_FINANCE_RENEWALS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.query_keys';
import type { RenewalRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsBulkWhatsAppModal';
import { formatRenewalMinorInr, openRenewalWhatsAppReminder } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsActionHelpers';
import { resolveRenewalsErrorKey, type RenewalsErrorMessageKey } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from 'sonner';

type ActionErrorCode = 'RENEW_FAILED' | 'REMINDER_FAILED' | 'RELEASE_SEAT_FAILED' | 'AUTO_RELEASE_FAILED';

class RenewalActionError extends Error {
  constructor(public readonly code: RenewalsErrorMessageKey) { super(code); this.name = 'RenewalActionError'; }
}

interface UseRenewalsActionsParams<T extends RenewalRecord> {
  renewalsList: T[];
  setRenewalsList: React.Dispatch<React.SetStateAction<T[]>>;
  pastGraceList: T[];
  confirm: (msg: string, cancelText: string, okText: string) => Promise<boolean>;
  setFeedbackMsg: (msg: string | null) => void;
  refreshRenewals?: () => Promise<void>;
  tManagerUi: (key: string) => string;
  linkedFineId?: string;
  onFineSettled?: () => void;
}

/** Coordinates idempotent renewal, reminder, and seat-release mutations for finance_renewals. */
export function useManagerFinanceRenewalsActions<T extends RenewalRecord>({
  renewalsList, pastGraceList, confirm, setFeedbackMsg, refreshRenewals, tManagerUi, linkedFineId, onFineSettled,
}: UseRenewalsActionsParams<T>) {
  const tErrors = useTranslations('manager.manager_renewals.errors');
  const queryClient = useQueryClient();
  const renewKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const reminderKeyRef = useRef<{ id: string; key: string } | null>(null);
  const releaseKeyRef = useRef<{ id: string; key: string } | null>(null);
  const autoReleaseKeyRef = useRef<string | null>(null);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_RENEWALS_QUERY_KEYS.all });
    if (refreshRenewals) await refreshRenewals();
  };
  const fail = (tag: string, code: ActionErrorCode, res: { statusCode: number; errorCode: string; requestId: string }): RenewalActionError => {
    logger.warn(tag, { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
    return new RenewalActionError(resolveRenewalsErrorKey(res.statusCode, res.errorCode, code));
  };
  const reportError = (err: unknown, fallback: ActionErrorCode, toastId: string, setNotice = true) => {
    const msg = tErrors(err instanceof RenewalActionError ? err.code : fallback);
    toast.error(msg, { id: toastId });
    if (setNotice) setFeedbackMsg(msg);
  };

  const renewMutation = useMutation({
    mutationFn: async (v: { id: string; planId?: string; amountPaidMinor: number; paymentMode: string; fineIds?: string[]; idempotencyKey: string }) => {
      const res = await renewManagerStudentSubscription(
        v.id,
        { planId: v.planId, amountPaidMinor: v.amountPaidMinor, paymentMode: v.paymentMode, ...(v.fineIds?.length ? { fineIds: v.fineIds } : {}) },
        v.idempotencyKey,
      );
      if (!res.success) throw fail('manager_renewals.renew_failed', 'RENEW_FAILED', res);
      return res.data;
    },
    onSuccess: async () => { renewKeyRef.current = null; onFineSettled?.(); await invalidate(); },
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

  const handleRenewStudent = async (id: number | string, studentName: string) => {
    if (!(await confirm(`Confirm subscription renewal: Extend subscription for ${studentName} by 30 days?`, tManagerUi('cancel') || 'Cancel', 'Renew (+30 Days)'))) return;
    const idStr = String(id);
    const target = renewalsList.find((item) => String(item.id) === idStr);
    const planId = (target as { planId?: string } | undefined)?.planId || undefined;
    const amountPaidMinor = Math.max(0, Math.round(Number(target?.due ?? 0)));
    const fineIds = linkedFineId && /^[0-9a-f-]{36}$/i.test(linkedFineId) ? [linkedFineId] : undefined;
    const fp = `${idStr}|${planId ?? ''}|${amountPaidMinor}|CASH|${fineIds?.join(',') ?? ''}`;
    if (renewKeyRef.current?.fp !== fp) renewKeyRef.current = { fp, key: createIdempotencyKey() };
    try {
      await renewMutation.mutateAsync({ id: idStr, planId, amountPaidMinor, paymentMode: 'CASH', fineIds, idempotencyKey: renewKeyRef.current.key });
      setFeedbackMsg(fineIds ? `Subscription renewed and linked fine settled for ${studentName}.` : `Subscription renewed successfully for ${studentName} (+30 days added).`);
    } catch (err) { reportError(err, 'RENEW_FAILED', 'renewals-renew-error'); }
  };

  const handleRemindStudent = async (studentName: string) => {
    const student = renewalsList.find((r) => r.studentName === studentName);
    if (!student) return;
    const msgText = `Hello ${student.studentName}, your Library subscription (${student.smartId} • ${student.plan}) ${student.daysLeft < 0 ? `expired ${Math.abs(student.daysLeft)} days ago` : `expires in ${student.daysLeft} days`}. Amount due: ${formatRenewalMinorInr(student.due)}. Please renew to maintain your seat access. — Library Administration`;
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
    handleAutoReleaseSeats, handleReleaseSingleSeat, handleRenewStudent, handleRemindStudent,
    isRenewing: renewMutation.isPending, isSendingReminder: reminderMutation.isPending,
  };
}
