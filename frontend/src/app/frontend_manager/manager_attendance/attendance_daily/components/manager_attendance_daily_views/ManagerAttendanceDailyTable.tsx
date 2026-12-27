'use client';
// RESPONSIBILITY: Daily attendance student roster list with empty state and accessible pagination.

import { ManagerAttendanceDailyEmptyState } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_empty_states/ManagerAttendanceDailyEmptyState';
import { ManagerAttendanceDailyStudentRow } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_widgets/ManagerAttendanceDailyStudentRow';
import type {
  AttStatus,
  ManagerAttendanceDailyTimeField,
  Student,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { Calendar } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceDailyTableProps {
  filtered: Student[];
  paginatedStudents: Student[];
  shift: string;
  shiftLabel: (value: string) => string;
  dateLabel: string;
  totalRows: number;
  startItem: number;
  endItem: number;
  pageSize: number;
  setPageSize: (size: number) => void;
  page: number;
  setPage: (page: number) => void;
  pageCount: number;
  effectivePage: number;
  onStatusChange: (id: string, status: AttStatus) => void;
  onFieldChange: (id: string, field: ManagerAttendanceDailyTimeField, val: string) => void;
  onMarkOut?: (student: Student) => void;
  onSendAlert: (student: Student) => void;
  onEvictOverstay?: (student: Student) => void;
  onViewHistory?: (student: Student) => void;
}

export function ManagerAttendanceDailyTable({
  filtered,
  paginatedStudents,
  shift,
  shiftLabel,
  dateLabel,
  totalRows,
  startItem,
  endItem,
  pageSize,
  setPageSize,
  setPage,
  pageCount,
  effectivePage,
  onStatusChange,
  onFieldChange,
  onMarkOut,
  onSendAlert,
  onEvictOverstay,
  onViewHistory,
}: ManagerAttendanceDailyTableProps) {
  const tUi = useTranslations('manager.manager_attendance.ui');

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="divide-y divide-border">
        {filtered.length === 0 ? (
          <ManagerAttendanceDailyEmptyState>
            <Calendar size={36} strokeWidth={1.75} className="text-text-secondary" aria-hidden="true" />
            <p className="font-semibold text-text-primary text-sm">
              {tUi('empty_shift_date', { shift: shiftLabel(shift), date: dateLabel })}
            </p>
            <p className="text-xs text-text-secondary">
              {tUi('try_selecting_a_different_shift_or_date')}
            </p>
          </ManagerAttendanceDailyEmptyState>
        ) : (
          paginatedStudents.map((student) => (
            <ManagerAttendanceDailyStudentRow
              key={student.id}
              student={student}
              onStatusChange={onStatusChange}
              onFieldChange={onFieldChange}
              onMarkOut={onMarkOut}
              onSendAlert={onSendAlert}
              onEvictOverstay={onEvictOverstay}
              onViewHistory={onViewHistory}
            />
          ))
        )}
      </div>

      {totalRows > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-text-secondary bg-surface-highlight">
          <span>{tUi('pagination_showing', { start: startItem, end: endItem, total: totalRows })}</span>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-1.5">
              <label htmlFor="daily-att-rows-per-page" className="text-xs text-text-secondary whitespace-nowrap">
                {tUi('rows_per_page')}
              </label>
              <select
                id="daily-att-rows-per-page"
                name="rowsPerPage"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(0);
                }}
                className="min-h-11 rounded-lg border border-border bg-card px-2.5 py-1 text-xs text-text-primary outline-none focus:ring-2 focus:ring-border-focus cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={effectivePage === 0}
                onClick={() => setPage(effectivePage - 1)}
                className="min-h-11 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-secondary hover:text-text-primary disabled:opacity-40 cursor-pointer motion-safe:transition-colors shadow-card"
              >
                {tUi('previous')}
              </button>
              <span className="text-xs font-medium whitespace-nowrap">
                {tUi('page_of', { current: effectivePage + 1, total: pageCount })}
              </span>
              <button
                type="button"
                disabled={effectivePage >= pageCount - 1}
                onClick={() => setPage(effectivePage + 1)}
                className="min-h-11 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-secondary hover:text-text-primary disabled:opacity-40 cursor-pointer motion-safe:transition-colors shadow-card"
              >
                {tUi('next')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
