'use client';
import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import {
  Activity,
  AlertTriangle,
  Armchair,
  ArrowRightLeft,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

export interface FloorTurnoverItem {
  id: string;
  student: Student;
  studentId: string;
  studentName: string;
  smartId: string;
  seatNumber: string;
  shift: string;
  type: 'CHECKOUT_VERIFICATION' | 'OVERSTAY_ALERT';
  timeRecorded: string;
  overstayMinutes?: number;
}

export interface ManagerAttendanceDailyFloorTurnoverQueueProps {
  students?: Student[];
  onTurnoverAction?: (student: Student, action: 'vacated' | 'flag_overstay' | 'fake_checkout') => Promise<boolean>;
}

export function ManagerAttendanceDailyFloorTurnoverQueue({
  students = [],
  onTurnoverAction,
}: ManagerAttendanceDailyFloorTurnoverQueueProps) {
  const t = useTranslations('manager.manager_attendance.ui');

  const items: FloorTurnoverItem[] = students
    .filter((s) => Boolean(s.isOverstay) || (s.status === 'present' && Boolean(s.outTime) && s.outTime !== '—'))
    .map((s) => ({
      id: s.id,
      student: s,
      studentId: s.id,
      studentName: s.name,
      smartId: s.smartId,
      seatNumber: s.seat || 'Unassigned',
      shift: s.shiftEnd ? `${s.shift} (${s.shiftEnd})` : s.shift,
      type: s.isOverstay ? ('OVERSTAY_ALERT' as const) : ('CHECKOUT_VERIFICATION' as const),
      timeRecorded: s.outTime && s.outTime !== '—' ? s.outTime : s.inTime,
      overstayMinutes: s.overstayMinutes,
    }));

  const pendingVerification = items.filter((i) => i.type === 'CHECKOUT_VERIFICATION');
  const activeOverstays = items.filter((i) => i.type === 'OVERSTAY_ALERT');

  const handleConfirmVacated = async (item: FloorTurnoverItem) => {
    const ok = onTurnoverAction ? await onTurnoverAction(item.student, 'vacated') : false;
    if (ok) {
      toast.success(t('vacated_success'), {
        id: `turnover-vacated-${item.id}`,
        description: `${item.seatNumber} is now marked checked out and clear.`,
      });
    }
  };

  const handleFlagOverstay = async (item: FloorTurnoverItem) => {
    const ok = onTurnoverAction ? await onTurnoverAction(item.student, 'flag_overstay') : false;
    if (ok) {
      toast.success(t('overstay_fined_success'), {
        id: `turnover-overstay-fine-${item.id}`,
        description: `Overstay logged for ${item.studentName}.`,
      });
    }
  };

  const handleReportFake = async (item: FloorTurnoverItem) => {
    const ok = onTurnoverAction ? await onTurnoverAction(item.student, 'fake_checkout') : false;
    if (ok) {
      toast.warning(t('fake_checkout_flagged'), {
        id: `turnover-fake-checkout-${item.id}`,
        description: `${item.studentName} desk kept occupied; checkout cleared.`,
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* ── Sub-header Stat Bar ── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-info-subtle text-info-text">
            <ArrowRightLeft className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-text-secondary">{t('stat_pending_verification')}</p>
            <p className="text-lg font-bold text-text-primary">{pendingVerification.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-danger-bg text-danger-text">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-text-secondary">{t('stat_active_overstays')}</p>
            <p className="text-lg font-bold text-danger-text">{activeOverstays.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-success-subtle text-success-text">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-text-secondary">{t('turnover_queue_tab')}</p>
            <p className="text-lg font-bold text-success-text">{items.length}</p>
          </div>
        </div>
      </div>

      {/* ── Queue Cards List ── */}
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center bg-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-subtle text-success-text mb-3">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="font-semibold text-text-primary">{t('no_turnover_alerts')}</h3>
          <p className="mt-1 text-xs text-text-secondary">
            All morning and evening shift handovers have been physically inspected.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isOverstay = item.type === 'OVERSTAY_ALERT';

            return (
              <article
                key={item.id}
                className={`relative flex flex-col justify-between gap-4 rounded-xl border p-4 shadow-sm motion-safe:transition-all sm:flex-row sm:items-center ${
                  isOverstay
                    ? 'border-danger bg-danger-bg'
                    : 'border-border bg-card'
                }`}
              >
                {/* Left Info Stack */}
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      isOverstay
                        ? 'bg-danger-bg text-danger-text'
                        : 'bg-primary-subtle text-primary'
                    }`}
                  >
                    {isOverstay ? (
                      <ShieldAlert className="h-5 w-5" />
                    ) : (
                      <Armchair className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-text-primary">{item.seatNumber}</span>
                      <span className="text-sm text-text-secondary">· {item.studentName} ({item.smartId})</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
                          isOverstay
                            ? 'bg-danger-bg text-danger-text'
                            : 'bg-info-bg text-info-text'
                        }`}
                      >
                        {isOverstay ? `⚠️ Overstay +${item.overstayMinutes ?? 0}m` : '📱 Checkout Inspection'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-text-secondary">
                      {item.shift} · Recorded at <strong className="text-text-primary">{item.timeRecorded}</strong>
                    </p>
                    <p className="mt-0.5 text-xs text-text-secondary">
                      {isOverstay
                        ? 'Student exceeded shift end time without checking out. Verify desk immediately.'
                        : 'Student recorded check-out. Inspect desk before next student arrives.'}
                    </p>
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isOverstay ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleConfirmVacated(item)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {t('manual_clear')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleFlagOverstay(item)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-danger-bg text-danger-text px-3 py-1.5 text-xs font-semibold hover:opacity-90 cursor-pointer"
                      >
                        <AlertTriangle className="h-4 w-4" />
                        {t('flag_overstay_fine')}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleReportFake(item)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-medium text-danger-text hover:bg-danger-bg cursor-pointer"
                      >
                        <AlertTriangle className="h-4 w-4" />
                        {t('report_fake_checkout')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleConfirmVacated(item)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:bg-primary-hover cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {t('confirm_vacated')}
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ManagerAttendanceDailyFloorTurnoverQueue;

