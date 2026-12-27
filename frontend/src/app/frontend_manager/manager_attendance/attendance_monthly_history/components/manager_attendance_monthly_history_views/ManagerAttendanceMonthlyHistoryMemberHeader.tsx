'use client';
// RESPONSIBILITY: Render header identity bar, month switcher, and print/export controls for the member monthly modal.

import type {
  Student,
  StudentMonthlyAttendanceSummary,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { formatMonthLabel } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryUtilities';
import { displayValue } from '@/lib/display_value';
import { Armchair, Calendar, Download, Printer, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface ManagerAttendanceMonthlyHistoryMemberHeaderProps {
  student: Student;
  summary: StudentMonthlyAttendanceSummary;
  monthOptions: string[];
  currentMonthId: string;
  selectedMonth: string;
  onSelectMonth: (monthId: string) => void;
  onPrintSlip: () => void;
  onExportCsv: () => void;
  onClose: () => void;
}

export function ManagerAttendanceMonthlyHistoryMemberHeader({
  student,
  summary,
  monthOptions,
  currentMonthId,
  selectedMonth,
  onSelectMonth,
  onPrintSlip,
  onExportCsv,
  onClose,
}: ManagerAttendanceMonthlyHistoryMemberHeaderProps) {
  const tUi = useTranslations('manager.manager_attendance_monthly_history.ui');
  const locale = useLocale();

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between border-b border-border pb-4 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-primary-subtle border border-primary text-text-primary flex items-center justify-center font-bold text-base shrink-0">
            {student.initials || student.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                id="member-monthly-history-title"
                className="text-lg sm:text-xl font-black text-text-primary truncate"
              >
                {displayValue(student.name)}
              </h2>
              {student.smartId && (
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-highlight border border-border text-text-secondary">
                  {student.smartId}
                </span>
              )}
              {student.shift && (
                <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-primary-subtle text-text-primary border border-border">
                  {tUi('shift_badge', { shift: student.shift })}
                </span>
              )}
              {student.seat && (
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-primary-subtle text-text-primary border border-primary inline-flex items-center gap-1">
                  <Armchair size={12} aria-hidden="true" /> {student.seat}
                </span>
              )}
            </div>
            <p className="text-xs text-text-secondary mt-1 flex items-center gap-2 flex-wrap">
              <span>{tUi('modal_subtitle')}</span>
              <span aria-hidden="true">•</span>
              <span className="font-semibold text-text-primary">{summary.monthLabel}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
          title={tUi('close_modal')}
          aria-label={tUi('close_modal')}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-highlight p-2.5 rounded-xl border border-border">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-bold text-text-secondary mr-1 shrink-0 inline-flex items-center gap-1">
            <Calendar size={13} className="text-text-primary" aria-hidden="true" /> {tUi('modal_month_label')}
          </span>
          {monthOptions.map((monthId) => {
            const label = formatMonthLabel(monthId, locale);
            const isSelected = selectedMonth === monthId;
            return (
              <button
                key={monthId}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectMonth(monthId)}
                className={`min-h-11 px-3 py-1 text-xs rounded-lg font-semibold motion-safe:transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-card text-text-secondary hover:text-text-primary border border-border'
                }`}
              >
                {monthId === currentMonthId ? tUi('month_current', { label }) : label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={onPrintSlip}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-sm"
            title={tUi('print_slip_title')}
          >
            <Printer size={14} aria-hidden="true" />
            <span>{tUi('print_slip')}</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-sm"
            title={tUi('export_month_csv_title')}
          >
            <Download size={14} aria-hidden="true" />
            <span>{tUi('export_csv')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
