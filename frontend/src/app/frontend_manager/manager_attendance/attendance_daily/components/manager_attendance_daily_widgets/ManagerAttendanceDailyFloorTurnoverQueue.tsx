'use client';
// RESPONSIBILITY: Floor turnover verification & overstay action queue wired to daily mark mutation.

import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { isStudentInTurnoverQueue } from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyMapping';
import { displayValue } from '@/lib/display_value';
import {
  Activity,
  AlertTriangle,
  Armchair,
  ArrowRightLeft,
  CheckCircle2,
  ClipboardCheck,
  ShieldAlert,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

export interface FloorTurnoverItem {
  id: string;
  student: Student;
  studentName: string;
  smartId: string;
  seatNumber: string;
  shift: string;
  type: 'CHECKOUT_VERIFICATION' | 'OVERSTAY_ALERT';
  timeRecorded: string;
  overstayMinutes: number;
}

export interface ManagerAttendanceDailyFloorTurnoverQueueProps {
  students?: Student[];
  isBusy?: boolean;
  onTurnoverAction?: (student: Student, action: 'vacated' | 'flag_overstay' | 'fake_checkout') => Promise<boolean>;
}

export function ManagerAttendanceDailyFloorTurnoverQueue({
  students = [],
  isBusy = false,
  onTurnoverAction,
}: ManagerAttendanceDailyFloorTurnoverQueueProps) {
  const tUi = useTranslations('manager.manager_attendance.ui');

  const items: FloorTurnoverItem[] = students
    .filter(isStudentInTurnoverQueue)
    .map((s) => ({
      id: s.id,
      student: s,
      studentName: s.name,
      smartId: s.smartId,
      seatNumber: displayValue(s.seat),
      shift: s.shiftEnd ? `${s.shift} (${s.shiftEnd})` : s.shift,
      type: s.isOverstay ? ('OVERSTAY_ALERT' as const) : ('CHECKOUT_VERIFICATION' as const),
      timeRecorded: displayValue(s.outTime && s.outTime !== '—' ? s.outTime : s.inTime),
      overstayMinutes: s.overstayMinutes ?? 0,
    }));

  const pendingVerification = items.filter((i) => i.type === 'CHECKOUT_VERIFICATION');
  const activeOverstays = items.filter((i) => i.type === 'OVERSTAY_ALERT');

  const handleConfirmVacated = async (item: FloorTurnoverItem) => {
    const ok = onTurnoverAction ? await onTurnoverAction(item.student, 'vacated') : false;
    if (ok) toast.success(tUi('vacated_success'), { id: `turnover-vacated-${item.id}` });
  };

  const handleFlagOverstay = async (item: FloorTurnoverItem) => {
    const ok = onTurnoverAction ? await onTurnoverAction(item.student, 'flag_overstay') : false;
    if (ok) toast.success(tUi('overstay_fined_success'), { id: `turnover-overstay-${item.id}` });
  };

  const handleReportFake = async (item: FloorTurnoverItem) => {
    const ok = onTurnoverAction ? await onTurnoverAction(item.student, 'fake_checkout') : false;
    if (ok) toast.warning(tUi('fake_checkout_flagged'), { id: `turnover-fake-${item.id}` });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-card">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-info-bg text-info-text">
            <ArrowRightLeft size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs text-text-secondary">{tUi('stat_pending_verification')}</p>
            <p className="text-lg font-bold text-text-primary">{pendingVerification.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-card">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-danger-bg text-danger-text">
            <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs text-text-secondary">{tUi('stat_active_overstays')}</p>
            <p className="text-lg font-bold text-danger-text">{activeOverstays.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-card">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-success-bg text-success-text">
            <Activity size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs text-text-secondary">{tUi('turnover_queue_tab')}</p>
            <p className="text-lg font-bold text-success-text">{items.length}</p>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center bg-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success-text mb-3">
            <CheckCircle2 size={22} strokeWidth={2} aria-hidden="true" />
          </div>
          <h3 className="font-semibold text-text-primary">{tUi('no_turnover_alerts')}</h3>
          <p className="mt-1 text-xs text-text-secondary">{tUi('turnover_all_inspected')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isOverstay = item.type === 'OVERSTAY_ALERT';
            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between gap-4 rounded-xl border p-4 shadow-card sm:flex-row sm:items-center ${
                  isOverstay ? 'border-danger bg-danger-bg' : 'border-border bg-card'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      isOverstay ? 'bg-danger-bg text-danger-text' : 'bg-primary-subtle text-primary-text'
                    }`}
                  >
                    {isOverstay ? (
                      <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Armchair size={18} strokeWidth={2} aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-text-primary">{item.seatNumber}</span>
                      <span className="text-sm text-text-secondary">
                        · {item.studentName} ({item.smartId})
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
                          isOverstay ? 'bg-danger-bg text-danger-text border border-danger' : 'bg-info-bg text-info-text border border-info'
                        }`}
                      >
                        {isOverstay ? (
                          <>
                            <AlertTriangle size={12} strokeWidth={2} aria-hidden="true" />
                            <span>{tUi('turnover_overstay_badge', { minutes: item.overstayMinutes })}</span>
                          </>
                        ) : (
                          <>
                            <ClipboardCheck size={12} strokeWidth={2} aria-hidden="true" />
                            <span>{tUi('turnover_checkout_badge')}</span>
                          </>
                        )}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-text-secondary">
                      {tUi('turnover_meta', { shift: item.shift, time: item.timeRecorded })}
                    </p>
                    <p className="mt-0.5 text-xs text-text-secondary">
                      {isOverstay ? tUi('turnover_overstay_desc') : tUi('turnover_checkout_desc')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isOverstay ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleConfirmVacated(item)}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                        <span>{tUi('manual_clear')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleFlagOverstay(item)}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-danger text-on-danger px-3 py-1.5 text-xs font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50"
                      >
                        <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
                        <span>{tUi('flag_overstay_fine')}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleReportFake(item)}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-medium text-danger-text hover:bg-danger-bg cursor-pointer disabled:opacity-50"
                      >
                        <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
                        <span>{tUi('report_fake_checkout')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleConfirmVacated(item)}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:opacity-90 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                        <span>{tUi('confirm_vacated')}</span>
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
