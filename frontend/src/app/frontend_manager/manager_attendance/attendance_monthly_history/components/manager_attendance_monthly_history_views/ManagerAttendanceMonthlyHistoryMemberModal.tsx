'use client';
// RESPONSIBILITY: Render accessible individual student monthly attendance calendar modal with slip print and CSV export.

import { ManagerAttendanceMonthlyHistoryCalendarGrid } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryCalendarGrid';
import { ManagerAttendanceMonthlyHistoryMemberHeader } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryMemberHeader';
import { ManagerAttendanceMonthlyHistoryMemberKpis } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryMemberKpis';
import {
  buildMonthOptionIds,
  getCurrentMonthId,
  MANAGER_ATTENDANCE_MONTHLY_HISTORY_STATUS_FILTERS,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import { useManagerAttendanceMonthlyHistoryDialogA11y } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/hooks/useManagerAttendanceMonthlyHistoryDialogA11y';
import type {
  AttendanceMonthlyHistoryStatusFilter,
  Student,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { exportManagerMemberMonthlyHistoryCsv } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryCsv';
import { getStudentMonthlyAttendance } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryUtilities';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Calendar, Table2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export interface ManagerAttendanceMonthlyHistoryMemberModalProps {
  isOpen: boolean;
  student: Student | null;
  onClose: () => void;
  initialMonth?: string;
  selectedMonth?: string;
  customStartDate?: string;
  customEndDate?: string;
  onSelectMonth?: (monthId: string) => void;
  monthOptions?: string[];
  onAuthorizeExport?: (memberId: string) => Promise<boolean>;
}

const FILTER_LABEL_KEYS: Record<AttendanceMonthlyHistoryStatusFilter, string> = {
  all: 'filter_all_days',
  present: 'status_present',
  absent: 'status_absent',
  late: 'status_late',
  leave: 'status_leave',
};

export function ManagerAttendanceMonthlyHistoryMemberModal({
  isOpen,
  student,
  onClose,
  initialMonth,
  selectedMonth: controlledMonth,
  customStartDate,
  customEndDate,
  onSelectMonth,
  monthOptions: providedMonthOptions,
  onAuthorizeExport,
}: ManagerAttendanceMonthlyHistoryMemberModalProps) {
  const tUi = useTranslations('manager.manager_attendance_monthly_history.ui');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const currentMonthId = useMemo(() => getCurrentMonthId(), []);

  const [internalMonth, setInternalMonth] = useState<string>(initialMonth || currentMonthId);
  const selectedMonth = controlledMonth ?? internalMonth;
  const setSelectedMonth = (nextMonth: string) => {
    if (onSelectMonth) onSelectMonth(nextMonth);
    else setInternalMonth(nextMonth);
  };
  const [activeView, setActiveView] = useState<'calendar' | 'table'>('calendar');
  const [statusFilter, setStatusFilter] = useState<AttendanceMonthlyHistoryStatusFilter>('all');

  useEffect(() => {
    if (initialMonth && !controlledMonth) setInternalMonth(initialMonth);
  }, [initialMonth, controlledMonth]);

  const activeDialogOpen = Boolean(isOpen && student);
  useModalScrollLock(activeDialogOpen);
  useManagerAttendanceMonthlyHistoryDialogA11y(activeDialogOpen, dialogRef, onClose);

  const monthOptions = useMemo(() => {
    const base = providedMonthOptions ?? buildMonthOptionIds();
    return base.includes(selectedMonth) ? base : [selectedMonth, ...base];
  }, [providedMonthOptions, selectedMonth]);

  const summary = useMemo(() => {
    if (!student) return null;
    const rangeKey = customStartDate && customEndDate ? `${customStartDate}..${customEndDate}` : selectedMonth;
    return getStudentMonthlyAttendance(student, rangeKey, locale);
  }, [student, customStartDate, customEndDate, selectedMonth, locale]);

  if (!isOpen || !student || !summary) return null;

  const filteredLogs = summary.dailyLogs.filter((log) =>
    statusFilter === 'all' ? true : log.status === statusFilter,
  );

  const handlePrintSlip = () => {
    window.print();
    toast.success(tUi('toast_slip_printed', { name: student.name }), {
      id: `monthly-slip-print-${student.id}`,
    });
  };

  const handleExportCsv = async () => {
    if (onAuthorizeExport) {
      const allowed = await onAuthorizeExport(student.id);
      if (!allowed) return;
    }
    exportManagerMemberMonthlyHistoryCsv(summary, student.smartId || student.id, selectedMonth);
    toast.success(tUi('toast_member_csv_exported', { month: summary.monthLabel, name: student.name }), {
      id: `monthly-history-csv-${student.id}`,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-monthly-history-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-4xl rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-5 max-h-[92vh] overflow-y-auto"
      >
        <ManagerAttendanceMonthlyHistoryMemberHeader
          student={student}
          summary={summary}
          monthOptions={monthOptions}
          currentMonthId={currentMonthId}
          selectedMonth={selectedMonth}
          onSelectMonth={setSelectedMonth}
          onPrintSlip={handlePrintSlip}
          onExportCsv={() => void handleExportCsv()}
          onClose={onClose}
        />

        <ManagerAttendanceMonthlyHistoryMemberKpis summary={summary} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="inline-flex bg-surface-highlight p-1 rounded-xl border border-border self-start gap-1">
            <button
              type="button"
              aria-pressed={activeView === 'calendar'}
              onClick={() => setActiveView('calendar')}
              className={`inline-flex min-h-11 items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg motion-safe:transition-colors cursor-pointer ${
                activeView === 'calendar'
                  ? 'bg-card text-text-primary shadow-sm font-bold'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Calendar size={14} aria-hidden="true" />
              <span>{tUi('view_calendar_grid')}</span>
            </button>
            <button
              type="button"
              aria-pressed={activeView === 'table'}
              onClick={() => setActiveView('table')}
              className={`inline-flex min-h-11 items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg motion-safe:transition-colors cursor-pointer ${
                activeView === 'table'
                  ? 'bg-card text-text-primary shadow-sm font-bold'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Table2 size={14} aria-hidden="true" />
              <span>{tUi('view_punch_ledger')}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-xs font-semibold text-text-secondary mr-1 shrink-0">{tUi('filter_label')}</span>
            {MANAGER_ATTENDANCE_MONTHLY_HISTORY_STATUS_FILTERS.map((filterId) => {
              const isActive = statusFilter === filterId;
              return (
                <button
                  key={filterId}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setStatusFilter(filterId)}
                  className={`min-h-11 px-2.5 py-1 text-xs rounded-lg font-medium motion-safe:transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-primary-subtle text-primary-text border border-primary font-bold'
                      : 'bg-card text-text-secondary hover:text-text-primary border border-border'
                  }`}
                >
                  {tUi(FILTER_LABEL_KEYS[filterId])}
                </button>
              );
            })}
          </div>
        </div>

        <ManagerAttendanceMonthlyHistoryCalendarGrid
          activeView={activeView}
          dailyLogs={summary.dailyLogs}
          filteredLogs={filteredLogs}
          statusFilter={statusFilter}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border">
          <p className="text-xs text-text-secondary">
            {tUi('modal_footer_summary', {
              days: summary.totalDays,
              name: student.name,
              smartId: student.smartId || student.id,
            })}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 py-2 rounded-xl border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-primary motion-safe:transition-colors cursor-pointer shadow-sm self-end sm:self-auto"
          >
            {tUi('close')}
          </button>
        </div>
      </div>
    </div>
  );
}
