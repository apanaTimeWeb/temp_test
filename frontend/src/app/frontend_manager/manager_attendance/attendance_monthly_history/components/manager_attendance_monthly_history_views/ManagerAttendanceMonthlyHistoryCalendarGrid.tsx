'use client';
// RESPONSIBILITY: Render localized calendar grid and responsive punch ledger table for a member's monthly logs.

import type {
  AttendanceMonthlyHistoryDayRecord,
  AttendanceMonthlyHistoryMonthStatus,
  AttendanceMonthlyHistoryStatusFilter,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { displayValue } from '@/lib/display_value';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceMonthlyHistoryCalendarGridProps {
  activeView: 'calendar' | 'table';
  dailyLogs: AttendanceMonthlyHistoryDayRecord[];
  filteredLogs: AttendanceMonthlyHistoryDayRecord[];
  statusFilter: AttendanceMonthlyHistoryStatusFilter;
}

export function ManagerAttendanceMonthlyHistoryCalendarGrid({
  activeView,
  dailyLogs,
  filteredLogs,
  statusFilter,
}: ManagerAttendanceMonthlyHistoryCalendarGridProps) {
  const tUi = useTranslations('manager.manager_attendance_monthly_history.ui');

  const renderStatusBadge = (status: AttendanceMonthlyHistoryMonthStatus) => {
    switch (status) {
      case 'present':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold bg-success-bg text-success-text border border-success">
            <CheckCircle2 size={11} aria-hidden="true" /> {tUi('status_present')}
          </span>
        );
      case 'absent':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold bg-danger-bg text-danger-text border border-danger">
            <XCircle size={11} aria-hidden="true" /> {tUi('status_absent')}
          </span>
        );
      case 'late':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold bg-warning-bg text-warning-text border border-warning">
            <Clock size={11} aria-hidden="true" /> {tUi('status_late')}
          </span>
        );
      case 'leave':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold bg-info-bg text-info-text border border-info">
            {tUi('status_leave')}
          </span>
        );
      case 'holiday':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium bg-surface-highlight text-text-secondary border border-border">
            {tUi('status_holiday')}
          </span>
        );
    }
  };

  if (dailyLogs.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface-highlight p-8 text-center">
        <p className="text-sm font-semibold text-text-primary">{tUi('empty_daily_logs_title')}</p>
        <p className="mt-1 text-xs text-text-secondary">{tUi('empty_daily_logs_body')}</p>
      </div>
    );
  }

  if (activeView === 'calendar') {
    return (
      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5 p-3 sm:p-4 bg-surface-highlight">
          {dailyLogs.map((log) => {
            const isFilteredOut = statusFilter !== 'all' && log.status !== statusFilter;
            const punchLabel =
              log.inTime && log.inTime !== '—' && log.inTime !== '-' ? log.inTime : tUi('no_punch');
            return (
              <div
                key={log.dayNumber}
                className={`p-2.5 rounded-xl border motion-safe:transition-colors flex flex-col justify-between gap-1.5 ${
                  isFilteredOut
                    ? 'opacity-30 border-border bg-card'
                    : log.status === 'present'
                      ? 'border-success bg-success-bg'
                      : log.status === 'absent'
                        ? 'border-danger bg-danger-bg'
                        : log.status === 'late'
                          ? 'border-warning bg-warning-bg'
                          : log.status === 'leave'
                            ? 'border-info bg-info-bg'
                            : 'border-border bg-card opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-bold text-text-primary">
                    {tUi('day_label', { day: log.dayNumber })}
                  </span>
                  <span className="text-xs uppercase font-semibold text-text-secondary">{log.dayOfWeek}</span>
                </div>
                <div className="my-0.5">{renderStatusBadge(log.status)}</div>
                <div className="text-xs font-mono text-text-secondary pt-1 border-t border-border flex items-center justify-between gap-1">
                  <span className="truncate">{punchLabel}</span>
                  {log.studyHours > 0 && <span className="font-semibold text-text-primary">{log.studyHours}h</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full border border-border rounded-xl bg-card overflow-hidden">
      <div className="md:hidden divide-y divide-border">
        {filteredLogs.length === 0 ? (
          <p className="p-6 text-center text-xs text-text-secondary">{tUi('empty_filtered_logs')}</p>
        ) : (
          filteredLogs.map((log) => (
            <div key={log.dayNumber} className="p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-text-primary">
                  {log.dateStr} <span className="text-text-secondary font-mono">({log.dayOfWeek})</span>
                </span>
                {renderStatusBadge(log.status)}
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div>
                  <span className="block text-text-secondary font-sans">{tUi('col_in_time')}</span>
                  <span className="text-text-primary">{displayValue(log.inTime)}</span>
                </div>
                <div>
                  <span className="block text-text-secondary font-sans">{tUi('col_out_time')}</span>
                  <span className="text-text-primary">{displayValue(log.outTime)}</span>
                </div>
                <div>
                  <span className="block text-text-secondary font-sans">{tUi('col_study_duration')}</span>
                  <span className="text-text-primary">
                    {log.studyHours > 0 ? tUi('hours_suffix', { hours: log.studyHours }) : '—'}
                  </span>
                </div>
              </div>
              <p className="text-xs text-text-secondary">{displayValue(log.verificationMethod)}</p>
            </div>
          ))
        )}
      </div>

      <div className="hidden md:block overflow-x-auto max-h-[420px]">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="sticky top-0 z-10 whitespace-nowrap bg-surface-highlight">
            <tr className="text-text-secondary uppercase tracking-wider text-xs border-b border-border">
              <th className="py-2.5 px-3 font-semibold">{tUi('col_date_day')}</th>
              <th className="py-2.5 px-3 font-semibold">{tUi('col_status')}</th>
              <th className="py-2.5 px-3 font-semibold">{tUi('col_in_time')}</th>
              <th className="py-2.5 px-3 font-semibold">{tUi('col_out_time')}</th>
              <th className="py-2.5 px-3 font-semibold">{tUi('col_study_duration')}</th>
              <th className="py-2.5 px-3 font-semibold">{tUi('col_verification_punch')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-text-secondary">
                  {tUi('empty_filtered_logs')}
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr key={log.dayNumber} className="hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="py-2.5 px-3 font-medium text-text-primary">
                    {log.dateStr} <span className="text-text-secondary font-normal font-mono">({log.dayOfWeek})</span>
                  </td>
                  <td className="py-2.5 px-3">{renderStatusBadge(log.status)}</td>
                  <td className="py-2.5 px-3 font-mono text-text-primary">{displayValue(log.inTime)}</td>
                  <td className="py-2.5 px-3 font-mono text-text-primary">{displayValue(log.outTime)}</td>
                  <td className="py-2.5 px-3 font-mono text-text-primary">
                    {log.studyHours > 0 ? tUi('hours_suffix', { hours: log.studyHours }) : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-text-secondary text-xs">
                    {displayValue(log.verificationMethod)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
