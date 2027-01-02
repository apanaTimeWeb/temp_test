'use client';
// RESPONSIBILITY: Segmented time-horizon filter bar with custom date range controls.

import { ABSENTEE_TIME_HORIZON_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/constants/ManagerAttendanceAbsenteeReportConstants';
import type { ManagerAbsenteeTimeHorizon } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { Calendar, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type { ManagerAbsenteeTimeHorizon };

export interface ManagerAttendanceAbsenteeTimeHorizonBarProps {
  timeHorizon: ManagerAbsenteeTimeHorizon;
  onChangeTimeHorizon: (horizon: ManagerAbsenteeTimeHorizon) => void;
  customStartDate: string;
  onCustomStartDateChange: (date: string) => void;
  customEndDate: string;
  onCustomEndDateChange: (date: string) => void;
}

const HORIZON_ACTIVE_CLASSES: Record<ManagerAbsenteeTimeHorizon, string> = {
  all: 'bg-primary border-primary text-on-primary shadow-card',
  today: 'bg-success border-success text-on-success shadow-card',
  this_week: 'bg-info border-info text-on-info shadow-card',
  this_month: 'bg-warning border-warning text-on-warning shadow-card',
  custom: 'bg-purple-bg border-purple-text text-purple-text shadow-card',
};

const HORIZON_LABEL_KEYS: Record<ManagerAbsenteeTimeHorizon, string> = {
  all: 'horizon_all',
  today: 'horizon_today',
  this_week: 'horizon_this_week',
  this_month: 'horizon_this_month',
  custom: 'horizon_custom',
};

export function ManagerAttendanceAbsenteeTimeHorizonBar({
  timeHorizon,
  onChangeTimeHorizon,
  customStartDate,
  onCustomStartDateChange,
  customEndDate,
  onCustomEndDateChange,
}: ManagerAttendanceAbsenteeTimeHorizonBarProps) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');
  const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

  return (
    <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-4 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-primary-subtle text-primary-text border border-primary flex items-center justify-center shrink-0">
          <Calendar size={16} strokeWidth={2} aria-hidden="true" />
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
            {tUi('horizon_title')}
          </span>
          <span className="text-xs font-medium text-text-secondary">{tUi('horizon_subtitle')}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div
          role="tablist"
          aria-label={tUi('horizon_title')}
          className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-highlight border border-border overflow-x-auto w-full sm:w-auto"
        >
          {ABSENTEE_TIME_HORIZON_KEYS.map((id) => {
            const isActive = timeHorizon === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeTimeHorizon(id)}
                className={`min-h-11 px-3 py-1.5 text-xs rounded-lg font-semibold whitespace-nowrap motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isActive
                    ? `${HORIZON_ACTIVE_CLASSES[id]} border shadow-card font-bold`
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {tUi(HORIZON_LABEL_KEYS[id])}
              </button>
            );
          })}
        </div>

        {timeHorizon === 'custom' && (
          <div className="flex items-center gap-2 flex-wrap text-xs bg-surface-highlight p-1.5 rounded-xl border border-border w-full sm:w-auto">
            <label className="flex items-center gap-1.5 text-text-secondary">
              <span className="text-xs font-medium">{tUi('date_from')}</span>
              <input
                id="absentee-custom-start-date"
                name="customStartDate"
                type="date"
                max={customEndDate || todayIst}
                value={customStartDate}
                onChange={(e) => onCustomStartDateChange(e.target.value)}
                className="min-h-11 px-2 py-1 bg-card border border-border rounded-lg text-xs text-text-primary outline-none focus:ring-2 focus:ring-border-focus cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1.5 text-text-secondary">
              <span className="text-xs font-medium">{tUi('date_to')}</span>
              <input
                id="absentee-custom-end-date"
                name="customEndDate"
                type="date"
                min={customStartDate || undefined}
                max={todayIst}
                value={customEndDate}
                onChange={(e) => onCustomEndDateChange(e.target.value)}
                className="min-h-11 px-2 py-1 bg-card border border-border rounded-lg text-xs text-text-primary outline-none focus:ring-2 focus:ring-border-focus cursor-pointer"
              />
            </label>
            {(customStartDate || customEndDate) && (
              <button
                type="button"
                onClick={() => {
                  onCustomStartDateChange('');
                  onCustomEndDateChange('');
                }}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded text-text-secondary hover:text-danger-text hover:bg-danger-bg motion-safe:transition-colors cursor-pointer"
                aria-label={tUi('clear_custom_dates')}
              >
                <X size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ManagerAttendanceAbsenteeTimeHorizonBar;
