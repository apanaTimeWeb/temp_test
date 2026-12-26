'use client';
// RESPONSIBILITY: Render 5 monthly attendance KPI summary cards inside the member drilldown modal.

import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import type { StudentMonthlyAttendanceSummary } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { useTranslations } from 'next-intl';

function progressWidthClass(pct: number): string {
  if (pct <= 0) return 'w-0';
  if (pct <= 10) return 'w-1/12';
  if (pct <= 20) return 'w-1/6';
  if (pct <= 30) return 'w-1/4';
  if (pct <= 38) return 'w-1/3';
  if (pct <= 46) return 'w-5/12';
  if (pct <= 54) return 'w-1/2';
  if (pct <= 62) return 'w-7/12';
  if (pct <= 70) return 'w-2/3';
  if (pct <= 79) return 'w-3/4';
  if (pct <= 87) return 'w-5/6';
  if (pct <= 95) return 'w-11/12';
  return 'w-full';
}

interface ManagerAttendanceMonthlyHistoryMemberKpisProps {
  summary: StudentMonthlyAttendanceSummary;
}

export function ManagerAttendanceMonthlyHistoryMemberKpis({
  summary,
}: ManagerAttendanceMonthlyHistoryMemberKpisProps) {
  const tUi = useTranslations('manager.manager_attendance_monthly_history.ui');
  const clampedRate = Math.min(100, Math.max(0, Math.round(summary.attendanceRate)));
  const isGood = summary.attendanceRate >= MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.ATTENDANCE_GOOD_RATE;
  const isWarn = summary.attendanceRate >= MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.ATTENDANCE_WARNING_RATE;
  const rateTextClass = isGood ? 'text-success-text' : isWarn ? 'text-warning-text' : 'text-danger-text';
  const rateFillClass = isGood ? 'bg-success' : isWarn ? 'bg-warning' : 'bg-danger';

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-card border border-border shadow-sm flex flex-col justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          {tUi('modal_kpi_rate')}
        </span>
        <div className="mt-2">
          <div className={`text-2xl font-black font-mono ${rateTextClass}`}>
            {summary.attendanceRate}%
          </div>
          <div
            className="w-full bg-surface-highlight rounded-full h-1.5 mt-2 overflow-hidden border border-border"
            role="progressbar"
            aria-valuenow={clampedRate}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={tUi('modal_kpi_rate')}
          >
            <div className={`h-full rounded-full ${progressWidthClass(clampedRate)} ${rateFillClass}`} />
          </div>
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-card border border-border shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-success-text">
          {tUi('modal_kpi_present')}
        </span>
        <div className="mt-2 text-2xl font-black text-success-text font-mono">
          {summary.presentDays}{' '}
          <span className="text-xs font-normal text-text-secondary">/ {summary.totalWorkingDays}</span>
        </div>
        <p className="text-xs text-text-secondary mt-1">{tUi('modal_kpi_present_hint')}</p>
      </div>

      <div className="p-3.5 rounded-xl bg-card border border-border shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-danger-text">
          {tUi('modal_kpi_absent')}
        </span>
        <div className="mt-2 text-2xl font-black text-danger-text font-mono">{summary.absentDays}</div>
        <p className="text-xs text-text-secondary mt-1">{tUi('modal_kpi_absent_hint')}</p>
      </div>

      <div className="p-3.5 rounded-xl bg-card border border-border shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-warning-text">
          {tUi('modal_kpi_late')}
        </span>
        <div className="mt-2 text-2xl font-black text-warning-text font-mono">{summary.lateDays}</div>
        <p className="text-xs text-text-secondary mt-1">{tUi('modal_kpi_late_hint')}</p>
      </div>

      <div className="p-3.5 rounded-xl bg-card border border-border shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
          {tUi('modal_kpi_hours')}
        </span>
        <div className="mt-2 text-2xl font-black text-text-primary font-mono">{summary.totalStudyHours}h</div>
        <p className="text-xs text-text-secondary mt-1">{tUi('modal_kpi_hours_hint')}</p>
      </div>
    </div>
  );
}
