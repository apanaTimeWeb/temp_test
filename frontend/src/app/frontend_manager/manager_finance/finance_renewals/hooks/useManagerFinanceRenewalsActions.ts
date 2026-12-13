import { renewManagerStudentSubscription } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import type { RenewalRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsBulkWhatsAppModal';
import { formatRenewalMinorInr } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsActionHelpers';
import { createIdempotencyKey } from '@/lib/api';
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
  renewalsList,
  setRenewalsList,
  pastGraceList,
  confirm,
  setFeedbackMsg,
  refreshRenewals,
  tManagerUi,
}: UseRenewalsActionsParams<T>) {
  const handleAutoReleaseSeats = async () => {
    const count = pastGraceList.length;
    if (count === 0) return;
    const ok = await confirm(
      `Release ${count} seats overdue by > 3 days? These seats will become vacant immediately for new admissions.`,
      tManagerUi('cancel') || 'Cancel',
      `Release ${count} Seats`
    );
    if (!ok) return;
    setRenewalsList((prev) =>
      prev.map((item) => (item.daysLeft < -3 ? { ...item, isSeatReleased: true } : item))
    );
    setFeedbackMsg(`Successfully released ${count} seats past 3-day grace period.`);
  };

  const handleReleaseSingleSeat = async (id: number | string, studentName: string) => {
    const ok = await confirm(
      `Release seat for ${studentName} (overdue > 3 days)? This will mark their seat as vacant.`,
      tManagerUi('cancel') || 'Cancel',
      'Release Seat'
    );
    if (!ok) return;
    setRenewalsList((prev) =>
      prev.map((item) => (String(item.id) === String(id) ? { ...item, isSeatReleased: true } : item))
    );
    setFeedbackMsg(`Seat for ${studentName} successfully vacated and released.`);
  };

  const handleRenewStudent = async (id: number | string, studentName: string) => {
    const confirmed = await confirm(
      `Confirm subscription renewal: Extend subscription for ${studentName} by 30 days?`,
      tManagerUi('cancel') || 'Cancel',
      'Renew (+30 Days)'
    );
    if (!confirmed) return;
    const target = renewalsList.find((item) => String(item.id) === String(id));
    const planId = String((target as { planId?: string } | undefined)?.planId || id);
    const amountPaidMinor = Math.max(100, Math.round(Number(target?.due || 1200) * 100));
    try {
      const res = await renewManagerStudentSubscription(
        String(id),
        {
          planId,
          amountPaidMinor,
          paymentMode: 'CASH',
        },
        createIdempotencyKey(),
      );
      if (!res.success) {
        const msg = res.message || `Failed to renew subscription for ${studentName}.`;
        toast.error(msg, { id: 'renewals-renew-error' });
        setFeedbackMsg(msg);
        return;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Failed to renew subscription for ${studentName}.`;
      toast.error(msg, { id: 'renewals-renew-error' });
      setFeedbackMsg(msg);
      return;
    }
    setRenewalsList((prev) =>
      prev.map((item) => {
        if (String(item.id) === String(id)) {
          const currentExpiry = new Date(item.expiryDate);
          const newExpiry = new Date(currentExpiry.getTime() + 30 * 24 * 60 * 60 * 1000);
          return {
            ...item,
            expiryDate: newExpiry.toISOString().split('T')[0],
            daysLeft: 30,
            due: 0,
            lastPaymentDate: new Date().toISOString().split('T')[0],
          };
        }
        return item;
      })
    );
    setFeedbackMsg(`Subscription renewed successfully for ${studentName} (+30 days added).`);
    if (refreshRenewals) {
      void refreshRenewals();
    }
  };

  const handleRemindStudent = (studentName: string) => {
    const student = renewalsList.find((r) => r.studentName === studentName);
    if (student) {
      const cleanPhone = `98765432${String(student.id).padStart(2, '0')}`;
      const text = encodeURIComponent(
        `Hello ${student.studentName}, your Library subscription (${student.smartId} • ${student.plan}) ${
          student.daysLeft < 0 ? `expired ${Math.abs(student.daysLeft)} days ago` : `expires in ${student.daysLeft} days`
        }. Amount due: ${formatRenewalMinorInr(student.due)}. Please renew to maintain your seat access. — Library Administration`
      );
      const rawPhone = (student as { phone?: string }).phone || cleanPhone;
      let digits = rawPhone.replace(/\D/g, '');
      if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
      const targetPhone = digits.length === 10 ? `91${digits}` : digits;
      const popup = window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
      if (popup) popup.opener = null;
    }
    setFeedbackMsg(`Renewal WhatsApp message opened for ${studentName}.`);
  };

  return {
    handleAutoReleaseSeats,
    handleReleaseSingleSeat,
    handleRenewStudent,
    handleRemindStudent,
  };
}
