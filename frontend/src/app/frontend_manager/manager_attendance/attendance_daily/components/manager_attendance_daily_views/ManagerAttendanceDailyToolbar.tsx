'use client';
// RESPONSIBILITY: Date navigator, debounced search, shift filter, status badges, and CSV export trigger.

import { MANAGER_ATTENDANCE_DAILY_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_daily/constants/ManagerAttendanceDailyConstants';
import { Calendar, Download, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceDailyToolbarProps {
  date: string;
  setDate: (d: string) => void;
  todayStr: string;
  yesterdayStr: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  shift: string;
  setShift: (s: string) => void;
  shiftOptions?: string[];
  present: number;
  absent: number;
  late: number;
  startItem: number;
  endItem: number;
  totalRows: number;
  onExportCsv: () => void;
  onResetPage: () => void;
}

export function ManagerAttendanceDailyToolbar({
  date,
  setDate,
  todayStr,
  yesterdayStr,
  searchQuery,
  setSearchQuery,
  shift,
  setShift,
  shiftOptions = [],
  present,
  absent,
  late,
  startItem,
  endItem,
  totalRows,
  onExportCsv,
  onResetPage,
}: ManagerAttendanceDailyToolbarProps) {
  const tUi = useTranslations('manager.manager_attendance.ui');

  const shiftLabel = (id: string) => {
    const map: Record<string, string> = {
      All: tUi('all'),
      Morning: tUi('morning'),
      Afternoon: tUi('afternoon'),
      Evening: tUi('evening'),
      Night: tUi('night'),
      'Full Day': tUi('full_day'),
    };
    return map[id] ?? id;
  };

  return (
    <>
      <div className="rounded-xl border border-border bg-card p-3 sm:p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar size={16} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            {tUi('roll_date_label')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-surface-highlight p-1 rounded-xl border border-border">
            <button
              type="button"
              onClick={() => {
                setDate(todayStr);
                onResetPage();
              }}
              className={`min-h-11 px-3 py-1.5 text-xs font-medium rounded-lg motion-safe:transition-colors cursor-pointer ${
                date === todayStr
                  ? 'bg-primary text-on-primary font-semibold shadow-card'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {tUi('date_today')}
            </button>
            <button
              type="button"
              onClick={() => {
                setDate(yesterdayStr);
                onResetPage();
              }}
              className={`min-h-11 px-3 py-1.5 text-xs font-medium rounded-lg motion-safe:transition-colors cursor-pointer ${
                date === yesterdayStr
                  ? 'bg-primary text-on-primary font-semibold shadow-card'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {tUi('date_yesterday')}
            </button>
          </div>

          <div className="flex items-center gap-1.5 bg-surface-highlight p-1 rounded-xl border border-border">
            <input
              id="daily-attendance-date-picker"
              name="attendanceDate"
              type="date"
              className="min-h-11 px-2.5 py-1 bg-card border border-border rounded-lg text-xs font-semibold text-text-primary outline-none focus:ring-2 focus:ring-border-focus cursor-pointer"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                onResetPage();
              }}
              aria-label={tUi('date')}
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search
                size={16}
                strokeWidth={2}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
                aria-hidden="true"
              />
              <input
                maxLength={MANAGER_ATTENDANCE_DAILY_LIMITS.SEARCH_MAX}
                id="daily-att-search"
                name="attendanceSearch"
                type="text"
                placeholder={tUi('search_placeholder')}
                aria-label={tUi('search_aria')}
                className="w-full min-h-11 pl-9 pr-11 py-1.5 bg-surface-highlight border border-border rounded-lg text-xs text-text-primary outline-none focus:ring-2 focus:ring-border-focus focus:bg-card"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  onResetPage();
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    onResetPage();
                  }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
                  aria-label={tUi('clear_search')}
                >
                  <X size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>

            <select
              id="daily-attendance-shift-filter"
              name="attendanceShift"
              aria-label={tUi('shift_filter_aria')}
              className="min-h-11 py-1.5 px-3 bg-input border border-border rounded-lg text-xs font-medium text-text-primary outline-none focus:ring-2 focus:ring-border-focus cursor-pointer"
              value={shift}
              onChange={(e) => {
                setShift(e.target.value);
                onResetPage();
              }}
            >
              {['All', ...shiftOptions.filter((opt) => opt !== 'All')].map((key) => (
                <option key={key} value={key}>
                  {shiftLabel(key)}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="px-2 py-0.5 rounded-full font-bold bg-success-bg text-success-text border border-success">
                {present} {tUi('present')}
              </span>
              <span className="px-2 py-0.5 rounded-full font-bold bg-danger-bg text-danger-text border border-danger">
                {absent} {tUi('absent')}
              </span>
              <span className="px-2 py-0.5 rounded-full font-bold bg-warning-bg text-warning-text border border-warning">
                {late} {tUi('late')}
              </span>
              <span className="text-xs font-semibold text-text-secondary px-1 shrink-0">
                {tUi('showing_students', { start: startItem, end: endItem, total: totalRows })}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:border-primary hover:bg-surface-hover motion-safe:transition-colors shadow-card shrink-0 cursor-pointer"
            title={tUi('export_csv_title')}
          >
            <Download size={16} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('export_csv')}</span>
          </button>
        </div>
      </div>
    </>
  );
}
