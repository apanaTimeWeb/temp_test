'use client';
// RESPONSIBILITY: Render responsive monthly attendance register (mobile cards + sticky desktop table).

import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import type {
  Student,
  StudentMonthlyAttendanceSummary,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { displayValue } from '@/lib/display_value';
import { Calendar, ChevronRight } from 'lucide-react';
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

interface ManagerAttendanceMonthlyHistoryRegisterTableProps {
  filtered: StudentMonthlyAttendanceSummary[];
  students: Student[];
  onOpenStudentHistory: (student: Student) => void;
  selectedMonthLabel: string;
  selectedShift: string;
}

function rateClasses(rate: number): { text: string; fill: string } {
  if (rate >= MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.ATTENDANCE_GOOD_RATE) {
    return { text: 'text-success-text', fill: 'bg-success' };
  }
  if (rate >= MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.ATTENDANCE_WARNING_RATE) {
    return { text: 'text-warning-text', fill: 'bg-warning' };
  }
  return { text: 'text-danger-text', fill: 'bg-danger' };
}

export function ManagerAttendanceMonthlyHistoryRegisterTable({
  filtered,
  students,
  onOpenStudentHistory,
  selectedMonthLabel,
  selectedShift,
}: ManagerAttendanceMonthlyHistoryRegisterTableProps) {
  const tUi = useTranslations('manager.manager_attendance_monthly_history.ui');

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="md:hidden divide-y divide-border">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-text-secondary">
            <p className="text-sm font-semibold text-text-primary">{tUi('empty_title')}</p>
            <p className="text-xs mt-1">{tUi('empty_body')}</p>
          </div>
        ) : (
          filtered.map((item) => {
            const studentObj = students.find((s) => s.id === item.studentId);
            const classes = rateClasses(item.attendanceRate);
            const clamped = Math.min(100, Math.max(0, Math.round(item.attendanceRate)));
            return (
              <article key={item.studentId} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-bold text-sm text-text-primary truncate">{displayValue(item.studentName)}</p>
                      {item.memberStatus?.toUpperCase() === 'EXPIRED' && (
                        <span data-testid={`monthly-history-expired-badge-${item.studentId}`} className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold border border-warning bg-warning-bg text-warning-text">
                          {tUi('status_expired')}
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-xs text-text-secondary">{displayValue(item.smartId)}</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-primary-subtle text-primary-text border border-border shrink-0">
                    {item.shift ? (/shift|शिफ्ट/i.test(item.shift) ? item.shift : tUi('shift_badge', { shift: item.shift })) : '—'}
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className={`font-bold ${classes.text}`}>{item.attendanceRate}%</span>
                    <span className="text-text-secondary">
                      {tUi('days_ratio', { present: item.presentDays + item.lateDays, total: item.totalWorkingDays })}
                    </span>
                  </div>
                  <div
                    className="w-full bg-surface-highlight rounded-full h-1.5 overflow-hidden border border-border"
                    role="progressbar"
                    aria-valuenow={clamped}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${item.studentName} ${tUi('col_rate')}`}
                  >
                    <div className={`h-full rounded-full ${progressWidthClass(clamped)} ${classes.fill}`} />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono">
                  <div>
                    <span className="block text-text-secondary font-sans">{tUi('col_present')}</span>
                    <span className="font-bold text-success-text">{item.presentDays}</span>
                  </div>
                  <div>
                    <span className="block text-text-secondary font-sans">{tUi('col_absent')}</span>
                    <span className="font-bold text-danger-text">{item.absentDays}</span>
                  </div>
                  <div>
                    <span className="block text-text-secondary font-sans">{tUi('col_late')}</span>
                    <span className="font-bold text-warning-text">{item.lateDays}</span>
                  </div>
                  <div>
                    <span className="block text-text-secondary font-sans">{tUi('col_hours_short')}</span>
                    <span className="text-primary-text">{item.totalStudyHours}h</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => studentObj && onOpenStudentHistory(studentObj)}
                  className="w-full inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-primary cursor-pointer"
                >
                  <Calendar size={14} aria-hidden="true" />
                  <span>{tUi('view_calendar')}</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </article>
            );
          })
        )}
      </div>

      <div className="hidden md:block w-full overflow-x-auto max-h-[540px]">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="sticky top-0 z-10 whitespace-nowrap bg-surface-highlight">
            <tr className="text-text-secondary uppercase tracking-wider text-xs border-b border-border">
              <th className="py-3 px-4 font-semibold">{tUi('col_student')}</th>
              <th className="py-3 px-4 font-semibold">{tUi('col_shift_seat')}</th>
              <th className="py-3 px-4 font-semibold min-w-[160px]">{tUi('col_rate')}</th>
              <th className="py-3 px-4 font-semibold text-center">{tUi('col_present')}</th>
              <th className="py-3 px-4 font-semibold text-center">{tUi('col_absent')}</th>
              <th className="py-3 px-4 font-semibold text-center">{tUi('col_late')}</th>
              <th className="py-3 px-4 font-semibold text-center">{tUi('col_study_hours')}</th>
              <th className="py-3 px-4 font-semibold text-right">{tUi('col_drilldown')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-text-secondary">
                  <p className="text-sm font-semibold text-text-primary">{tUi('empty_title')}</p>
                  <p className="text-xs mt-1">{tUi('empty_body')}</p>
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const studentObj = students.find((s) => s.id === item.studentId);
                const classes = rateClasses(item.attendanceRate);
                const clamped = Math.min(100, Math.max(0, Math.round(item.attendanceRate)));
                return (
                  <tr
                    key={item.studentId}
                    className="hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                    onClick={() => studentObj && onOpenStudentHistory(studentObj)}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-primary-subtle border border-primary text-primary-text flex items-center justify-center font-bold text-xs shrink-0">
                          {item.studentName.trim().split(/\s+/).filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || 'ST'}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-text-primary leading-tight">
                              {displayValue(item.studentName)}
                            </span>
                            {item.memberStatus?.toUpperCase() === 'EXPIRED' && (
                              <span data-testid={`monthly-history-expired-badge-desktop-${item.studentId}`} className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold border border-warning bg-warning-bg text-warning-text">
                                {tUi('status_expired')}
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-xs text-text-secondary mt-0.5 block">
                            {displayValue(item.smartId)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="space-y-0.5">
                        <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-primary-subtle text-primary-text border border-border">
                          {item.shift ? (/shift|शिफ्ट/i.test(item.shift) ? item.shift : tUi('shift_badge', { shift: item.shift })) : '—'}
                        </span>
                        <span className="block text-xs text-text-secondary font-mono">
                          {displayValue(item.seat)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className={`font-bold ${classes.text}`}>{item.attendanceRate}%</span>
                          <span className="text-xs text-text-secondary">
                            {tUi('days_ratio', { present: item.presentDays + item.lateDays, total: item.totalWorkingDays })}
                          </span>
                        </div>
                        <div
                          className="w-full bg-surface-highlight rounded-full h-1.5 overflow-hidden border border-border"
                          role="progressbar"
                          aria-valuenow={clamped}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${item.studentName} ${tUi('col_rate')}`}
                        >
                          <div className={`h-full rounded-full ${progressWidthClass(clamped)} ${classes.fill}`} />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-success-text">{item.presentDays}</td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-danger-text">{item.absentDays}</td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-warning-text">{item.lateDays}</td>
                    <td className="py-3 px-4 text-center font-mono text-text-primary">{item.totalStudyHours}h</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (studentObj) onOpenStudentHistory(studentObj);
                        }}
                        className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors shadow-sm cursor-pointer"
                        title={tUi('open_calendar_title', { name: item.studentName })}
                      >
                        <Calendar size={13} className="text-text-primary" aria-hidden="true" />
                        <span>{tUi('view_calendar')}</span>
                        <ChevronRight size={13} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="p-3 bg-surface-highlight border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-text-secondary">
        <span>{tUi('footer_showing', { count: filtered.length, month: selectedMonthLabel })}</span>
        <span className="font-semibold text-primary-text">{tUi('footer_shift_scope', { shift: selectedShift })}</span>
      </div>
    </div>
  );
}
