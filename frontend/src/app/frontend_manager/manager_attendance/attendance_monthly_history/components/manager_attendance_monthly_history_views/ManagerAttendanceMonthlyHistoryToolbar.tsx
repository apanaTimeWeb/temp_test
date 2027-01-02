'use client';
// RESPONSIBILITY: Render localized month selector, search input, shift filters, and CSV/Print/Server CSV controls.

import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import { formatMonthLabel } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryUtilities';
import { MultiSelectDropdown } from '@/components/ui/select/MultiSelectDropdown';
import { Calendar, CloudDownload, Printer, Search, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface ManagerAttendanceMonthlyHistoryToolbarProps {
  monthOptions: string[];
  currentMonthId: string;
  selectedMonth: string;
  onSelectMonth: (monthId: string) => void;
  customStartDate?: string;
  customEndDate?: string;
  onCustomDateChange?: (startDate: string, endDate: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedShifts: string[];
  onSelectShifts: (shifts: string[]) => void;
  shiftOptions?: string[];
  onExportServerCsv?: () => void;
  isExportingServerCsv?: boolean;
  onPrint: () => void;
}

const SHIFT_LABEL_KEYS: Record<string, string> = {
  All: 'shift_all',
  Morning: 'shift_morning',
  Afternoon: 'shift_afternoon',
  Evening: 'shift_evening',
  Night: 'shift_night',
  'Full Day': 'shift_full_day',
};

export function ManagerAttendanceMonthlyHistoryToolbar({
  monthOptions,
  currentMonthId,
  selectedMonth,
  onSelectMonth,
  customStartDate = '',
  customEndDate = '',
  onCustomDateChange,
  searchQuery,
  onSearchChange,
  selectedShifts,
  onSelectShifts,
  shiftOptions = [],
  onExportServerCsv,
  isExportingServerCsv = false,
  onPrint,
}: ManagerAttendanceMonthlyHistoryToolbarProps) {
  const tUi = useTranslations('manager.manager_attendance_monthly_history.ui');
  const locale = useLocale();
  const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          <Calendar size={16} className="text-text-primary shrink-0" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary mr-1 shrink-0">
            {tUi('select_month')}
          </span>
          {monthOptions.map((monthId) => {
            const label = formatMonthLabel(monthId, locale);
            const isCurrent = monthId === currentMonthId;
            const isSelected = selectedMonth === monthId;
            return (
              <button
                key={monthId}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectMonth(monthId)}
                className={`min-h-11 px-3 py-1.5 text-xs rounded-xl font-semibold motion-safe:transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary border border-border'
                }`}
              >
                {isCurrent ? tUi('month_current', { label }) : label}
              </button>
            );
          })}
          {onCustomDateChange && (
            <div className="flex items-center gap-1.5 pl-2 border-l border-border shrink-0">
              <label htmlFor="att-hist-from" className="text-xs text-text-secondary whitespace-nowrap">{tUi('date_from')}</label>
              <input
                id="att-hist-from"
                type="date"
                value={customStartDate}
                max={customEndDate || todayIst}
                onChange={(e) => onCustomDateChange(e.target.value, customEndDate)}
                className="min-h-11 rounded-lg border border-border bg-input px-2 text-xs text-text-primary"
              />
              <label htmlFor="att-hist-to" className="text-xs text-text-secondary whitespace-nowrap">{tUi('date_to')}</label>
              <input
                id="att-hist-to"
                type="date"
                value={customEndDate}
                min={customStartDate || undefined}
                max={todayIst}
                onChange={(e) => onCustomDateChange(customStartDate, e.target.value)}
                className="min-h-11 rounded-lg border border-border bg-input px-2 text-xs text-text-primary"
              />
              {(customStartDate || customEndDate) && (
                <button
                  type="button"
                  onClick={() => onCustomDateChange('', '')}
                  className="min-h-11 px-2 rounded-lg border border-border text-xs text-text-secondary hover:bg-surface-hover cursor-pointer"
                >
                  {tUi('clear_dates')}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-auto">
          {onExportServerCsv && (
            <button
              type="button"
              onClick={onExportServerCsv}
              disabled={isExportingServerCsv}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-60 disabled:cursor-not-allowed motion-safe:transition-colors cursor-pointer shadow-sm"
              title={tUi('export_server_csv_title')}
            >
              <CloudDownload size={14} aria-hidden="true" />
              <span>{isExportingServerCsv ? tUi('exporting_server_csv') : tUi('export_server_csv')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-sm"
            title={tUi('print_register_title')}
          >
            <Printer size={14} aria-hidden="true" />
            <span>{tUi('print_register')}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
            aria-hidden="true"
          />
          <input id="attendancemonthlyhistorytoolbar_input_1_1" name="input_1_1"
            maxLength={MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.SEARCH_MAX}
            type="search"
            aria-label={tUi('search_aria')}
            placeholder={tUi('search_placeholder')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-h-11 w-full pl-9 pr-10 py-2 bg-surface-highlight border border-border rounded-xl text-xs text-text-primary outline-none focus:border-border-focus focus:bg-card motion-safe:transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-text-secondary hover:text-text-primary cursor-pointer"
              aria-label={tUi('clear_search')}
              title={tUi('clear_search')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-semibold text-text-secondary shrink-0">{tUi('shift_filter')}</span>
          <div className="min-w-[170px]">
            <MultiSelectDropdown
              id="monthly-history-shift-filter"
              name="shiftFilter"
              aria-label={tUi('shift_filter')}
              data-testid="monthly-history-shift-multiselect"
              options={shiftOptions
                .filter((opt) => opt !== 'All')
                .map((shift) => ({ value: shift, label: SHIFT_LABEL_KEYS[shift] ? tUi(SHIFT_LABEL_KEYS[shift]) : shift }))}
              values={selectedShifts}
              onChange={onSelectShifts}
              placeholder={tUi('shift_all')}
              selectedCountLabel={(count) => tUi('shifts_selected_count', { count })}
              emptyMessage={tUi('no_shifts_found')}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
