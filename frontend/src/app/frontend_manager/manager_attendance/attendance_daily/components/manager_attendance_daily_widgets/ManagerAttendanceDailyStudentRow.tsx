'use client';
// RESPONSIBILITY: Single student daily attendance row with status toggle, time inputs, overstay alert, and history link.

import { MANAGER_ATTENDANCE_DAILY_ROUTES } from '@/app/frontend_manager/manager_attendance/attendance_daily/config/manager_attendance_daily.url_config';
import { MANAGER_ATTENDANCE_DAILY_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_daily/constants/ManagerAttendanceDailyConstants';
import type { ManagerAttendanceDailyStudentRowProps } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { displayValue } from '@/lib/display_value';
import { AlertTriangle, Bell, Calendar, CheckCircle, Clock, LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

export function ManagerAttendanceDailyStudentRow({
  student,
  onStatusChange,
  onFieldChange,
  onMarkOut,
  onSendAlert,
  onEvictOverstay,
  onViewHistory,
}: ManagerAttendanceDailyStudentRowProps) {
  const tUi = useTranslations('manager.manager_attendance.ui');
  const isAlert = student.consecutiveAbsent >= MANAGER_ATTENDANCE_DAILY_LIMITS.CONSECUTIVE_ABSENT_ALERT;
  const isOverstay = Boolean(student.isOverstay);
  const shiftMap: Record<string, string> = {
    Morning: tUi('morning'),
    Afternoon: tUi('afternoon'),
    Evening: tUi('evening'),
    Night: tUi('night'),
    'Full Day': tUi('full_day'),
  };

  const statusActiveClass = (status: 'present' | 'absent' | 'late') => {
    if (status === 'present') return 'bg-success-bg text-success-text border-success';
    if (status === 'absent') return 'bg-danger-bg text-danger-text border-danger';
    return 'bg-warning-bg text-warning-text border-warning';
  };

  return (
    <div
      className={`flex flex-wrap items-center gap-3.5 px-5 py-4 border-b border-border last:border-b-0 hover:bg-surface-hover${
        isAlert ? ' bg-warning-bg border-l-[3px] border-l-warning' : ''
      }${isOverstay ? ' border-2 border-danger bg-danger-bg' : ''}`}
    >
      <div
        className="w-10 h-10 rounded-xl shrink-0 bg-primary-subtle text-primary-text flex items-center justify-center text-sm font-bold border border-border"
        aria-hidden="true"
      >
        {displayValue(student.initials)}
      </div>

      <div className="flex-1 min-w-[160px]">
        <div className="font-semibold text-sm text-text-primary flex items-center gap-2 flex-wrap">
          <span>{displayValue(student.name)}</span>
          {isOverstay && (
            <span className="px-2 py-0.5 rounded-full text-xs font-extrabold uppercase bg-danger text-on-danger">
              {tUi('overstay_alert_badge')}
            </span>
          )}
        </div>
        <div className="text-xs text-text-secondary mt-0.5 flex items-center gap-1.5 flex-wrap">
          <span className="font-mono">{displayValue(student.smartId)}</span>
          {student.shift && (() => {
            const label = shiftMap[student.shift] ?? student.shift;
            const hasShiftWord = /shift|शिफ्ट/i.test(label);
            return (
              <>
                <span>·</span>
                <span>{hasShiftWord ? label : `${label} ${tUi('shift_dbd79b')}`}</span>
              </>
            );
          })()}
          {student.seat && (
            <>
              <span>·</span>
              <span>{student.seat}</span>
            </>
          )}
          <span>·</span>
          {onViewHistory ? (
            <button
              type="button"
              onClick={() => onViewHistory(student)}
              className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary-text underline underline-offset-2 cursor-pointer"
            >
              <Calendar size={13} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('monthly_history_link')}</span>
            </button>
          ) : (
            <Link
              href={MANAGER_ATTENDANCE_DAILY_ROUTES.memberMonthlyHistory(student.smartId)}
              className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary-text underline underline-offset-2"
            >
              <Calendar size={13} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('monthly_history_link')}</span>
            </Link>
          )}
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap" role="group" aria-label={`${tUi('attendance')} — ${student.name}`}>
        {(['present', 'absent', 'late'] as const).map((status) => (
          <button
            type="button"
            key={status}
            onClick={() => onStatusChange(student.id, status)}
            aria-pressed={student.status === status}
            className={`inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
              student.status === status
                ? statusActiveClass(status)
                : 'border-border bg-transparent text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            {status === 'present' ? (
              <>
                <CheckCircle size={14} strokeWidth={2} aria-hidden="true" />
                <span>{tUi('present')}</span>
              </>
            ) : status === 'absent' ? (
              <span>{tUi('absent_e3967d')}</span>
            ) : (
              <>
                <Clock size={14} strokeWidth={2} aria-hidden="true" />
                <span>{tUi('late')}</span>
              </>
            )}
          </button>
        ))}
      </div>

      {(student.status === 'present' || student.status === 'late') && (
        <div className="flex items-end gap-2 flex-wrap">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-text-secondary" htmlFor={`eng-attendance-in-${student.id}`}>
              {tUi('in')}
            </label>
            <input
              id={`eng-attendance-in-${student.id}`}
              name={`inTime-${student.id}`}
              type="time"
              className="w-28 min-h-11 px-2.5 py-1.5 rounded-lg text-xs bg-input text-text-primary border border-border focus:outline-none focus:ring-2 focus:ring-border-focus"
              value={student.inTime === '—' ? '' : student.inTime}
              aria-label={`${tUi('in')} — ${student.name}`}
              onChange={(event) => onFieldChange(student.id, 'inTime', event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-text-secondary" htmlFor={`eng-attendance-out-${student.id}`}>
              {tUi('out')}
            </label>
            <input
              id={`eng-attendance-out-${student.id}`}
              name={`outTime-${student.id}`}
              type="time"
              className="w-28 min-h-11 px-2.5 py-1.5 rounded-lg text-xs bg-input text-text-primary border border-border focus:outline-none focus:ring-2 focus:ring-border-focus"
              value={student.outTime === '—' ? '' : student.outTime}
              aria-label={`${tUi('out')} — ${student.name}`}
              onChange={(event) => onFieldChange(student.id, 'outTime', event.target.value)}
            />
          </div>
          {onMarkOut && (
            <button
              type="button"
              onClick={() => onMarkOut(student)}
              data-testid={`manager_attendance_daily-mark-out-${student.id}`}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-info bg-info-bg px-3 py-2 text-xs font-semibold text-info-text hover:bg-surface-hover cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <LogOut size={14} strokeWidth={2} aria-hidden="true" />
              <span>{student.outTime && student.outTime !== '—' ? tUi('update_out_btn') : tUi('mark_out_btn')}</span>
            </button>
          )}
        </div>
      )}

      {isOverstay && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl bg-danger-bg border border-danger text-danger-text text-xs font-semibold">
          <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
          <span className="font-bold">
            {tUi('overstay_detail', {
              shiftEnd: displayValue(student.shiftEnd),
              minutes: student.overstayMinutes ?? 0,
            })}
          </span>
          {onEvictOverstay && (
            <button
              type="button"
              onClick={() => onEvictOverstay(student)}
              className="ml-auto min-h-11 px-3 py-1.5 text-xs font-bold rounded-lg bg-danger hover:opacity-90 text-on-danger shadow-card cursor-pointer whitespace-nowrap"
            >
              {tUi('evict_vacate_btn')}
            </button>
          )}
        </div>
      )}

      {isAlert && (
        <div className="flex items-center gap-2 ml-auto flex-wrap">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
            <AlertTriangle size={13} strokeWidth={2} aria-hidden="true" />
            <span>
              {student.consecutiveAbsent} {tUi('days_consecutive')}
            </span>
          </span>
          {onSendAlert ? (
            <button
              type="button"
              onClick={() => onSendAlert(student)}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg border border-warning bg-card text-xs font-semibold text-warning-text hover:bg-warning-bg cursor-pointer"
            >
              <Bell size={14} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('send_notice_btn')}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-text-secondary cursor-not-allowed"
            >
              <Bell size={14} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('alert_unavailable')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
