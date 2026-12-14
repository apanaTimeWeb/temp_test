'use client';
// DATA FLOW: Renewals page -> useManagerFinanceRenewalsActions -> finance_renewals.api -> backend.

import { renewManagerStudentSubscription, sendManagerRenewalReminder } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { MANAGER_FINANCE_RENEWALS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.query_keys';
import type { RenewalRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsBulkWhatsAppModal';
import { formatRenewalMinorInr } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsActionHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

interface UseRenewalsActionsParams<T extends RenewalRecord> {
  renewalsList: T[];
  setRenewalsList: React.Dispatch<React.SetStateAction<T[]>>;
  pastGraceList: T[];
  confirm: (msg: string, cancelText: string, okText: string) => Promise<boolean>;
  setFeedbackMsg: (msg: string | null) => void;
  refreshRenewals?: () => Promise<void>;
  tManagerUi: (key: string) => string;
}

export function useManagerFinanceRenewalsActions<T extends RenewalRecord>({
  renewalsList, setRenewalsList, pastGraceList, confirm, setFeedbackMsg, refreshRenewals, tManagerUi,
}: UseRenewalsActionsParams<T>) {
  const queryClient = useQueryClient();
  const renewIdempotencyKeyRef = useRef<string | null>(null);
  const renewIntentTargetRef = useRef<string | null>(null);
  const reminderIdempotencyKeyRef = useRef<string | null>(null);
  const reminderIntentTargetRef = useRef<string | null>(null);

  const renewMutation = useMutation({
    mutationFn: async (vars: { id: string; planId: string; amountPaidMinor: number; paymentMode: string; idempotencyKey: string }) => {
      const res = await renewManagerStudentSubscription(vars.id, { planId: vars.planId, amountPaidMinor: vars.amountPaidMinor, paymentMode: vars.paymentMode }, vars.idempotencyKey);
      if (!res.success) throw new Error(res.message || 'Failed to renew subscription.');
      return res.data;
    },
    onSuccess: async () => {
      renewIdempotencyKeyRef.current = null;
      renewIntentTargetRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_RENEWALS_QUERY_KEYS.all });
      if (refreshRenewals) await refreshRenewals();
    },
  });

  const reminderMutation = useMutation({
    mutationFn: async (vars: { id: string; idempotencyKey: string }) => {
      const res = await sendManagerRenewalReminder(vars.id, vars.idempotencyKey);
      if (!res.success) throw new Error(res.message || 'Failed to log renewal reminder.');
      return res.data;
    },
    onSuccess: () => {
      reminderIdempotencyKeyRef.current = null;
      reminderIntentTargetRef.current = null;
    },
  });

  const handleAutoReleaseSeats = async () => {
    const count = pastGraceList.length;
    if (count === 0) return;
    const ok = await confirm(`Release ${count} seats overdue by > 3 days? These seats will become vacant immediately for new admissions.`, tManagerUi('cancel') || 'Cancel', `Release ${count} Seats`);
    if (!ok) return;
    setRenewalsList((prev) => prev.map((item) => (item.daysLeft < -3 ? { ...item, isSeatReleased: true } : item)));
    setFeedbackMsg(`Successfully released ${count} seats past 3-day grace period.`);
  };

  const handleReleaseSingleSeat = async (id: number | string, studentName: string) => {
    const ok = await confirm(`Release seat for ${studentName} (overdue > 3 days)? This will mark their seat as vacant.`, tManagerUi('cancel') || 'Cancel', 'Release Seat');
    if (!ok) return;
    setRenewalsList((prev) => prev.map((item) => (String(item.id) === String(id) ? { ...item, isSeatReleased: true } : item)));
    setFeedbackMsg(`Seat for ${studentName} successfully vacated and released.`);
  };

  const handleRenewStudent = async (id: number | string, studentName: string) => {
    const confirmed = await confirm(`Confirm subscription renewal: Extend subscription for ${studentName} by 30 days?`, tManagerUi('cancel') || 'Cancel', 'Renew (+30 Days)');
    if (!confirmed) return;
    const idStr = String(id);
    if (renewIntentTargetRef.current !== idStr || !renewIdempotencyKeyRef.current) {
      renewIntentTargetRef.current = idStr;
      renewIdempotencyKeyRef.current = createIdempotencyKey();
    }
    const target = renewalsList.find((item) => String(item.id) === idStr);
    const planId = String((target as { planId?: string } | undefined)?.planId || idStr);
    const amountPaidMinor = Math.max(100, Math.round(Number(target?.due || 1200) * 100));
    try {
      await renewMutation.mutateAsync({ id: idStr, planId, amountPaidMinor, paymentMode: 'CASH', idempotencyKey: renewIdempotencyKeyRef.current });
      setFeedbackMsg(`Subscription renewed successfully for ${studentName} (+30 days added).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Failed to renew subscription for ${studentName}.`;
      toast.error(msg, { id: 'renewals-renew-error' });
      setFeedbackMsg(msg);
    }
  };

  const handleRemindStudent = async (studentName: string) => {
    const student = renewalsList.find((r) => r.studentName === studentName);
    if (student) {
      const idStr = String(student.id);
      if (reminderIntentTargetRef.current !== idStr || !reminderIdempotencyKeyRef.current) {
        reminderIntentTargetRef.current = idStr;
        reminderIdempotencyKeyRef.current = createIdempotencyKey();
      }
      const text = encodeURIComponent(`Hello ${student.studentName}, your Library subscription (${student.smartId} • ${student.plan}) ${student.daysLeft < 0 ? `expired ${Math.abs(student.daysLeft)} days ago` : `expires in ${student.daysLeft} days`}. Amount due: ${formatRenewalMinorInr(student.due)}. Please renew to maintain your seat access. — Library Administration`);
      let digits = ((student as { phone?: string }).phone || '').replace(/\D/g, '');
      if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
      const targetPhone = digits.length === 10 ? `91${digits}` : digits;
      if (targetPhone) {
        const popup = window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
        if (popup) popup.opener = null;
      }
      try {
        await reminderMutation.mutateAsync({ id: idStr, idempotencyKey: reminderIdempotencyKeyRef.current });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Failed to log renewal reminder for ${studentName}.`, { id: 'renewals-reminder-error' });
      }
    }
    setFeedbackMsg(`Renewal WhatsApp message opened for ${studentName}.`);
  };

  return {
    handleAutoReleaseSeats, handleReleaseSingleSeat, handleRenewStudent, handleRemindStudent,
    isRenewing: renewMutation.isPending, isSendingReminder: reminderMutation.isPending,
  };
}
