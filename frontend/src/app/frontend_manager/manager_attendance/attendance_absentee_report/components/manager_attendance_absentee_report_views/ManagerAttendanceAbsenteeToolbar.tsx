'use client';
// RESPONSIBILITY: Filter toolbar for shift, alert status, leave status, threshold, and debounced search.

import {
  ABSENTEE_ALERT_FILTER_KEYS,
  ABSENTEE_LEAVE_FILTER_KEYS,
  ABSENTEE_THRESHOLD_KEYS,
  MANAGER_ATTENDANCE_ABSENTEE_LIMITS,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/constants/ManagerAttendanceAbsenteeReportConstants';
import { RotateCcw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceAbsenteeToolbarProps {
  shift: string;
  shiftOptions?: string[];
  onShiftChange: (value: string) => void;
  alertStatusFilter: 'all' | 'pending' | 'notified';
  onAlertStatusChange: (value: 'all' | 'pending' | 'notified') => void;
  leaveStatusFilter: 'all' | 'unexcused_risk' | 'on_leave';
  onLeaveStatusChange: (value: 'all' | 'unexcused_risk' | 'on_leave') => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  threshold: string;
  onThresholdChange: (value: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  criticalCount: number;
  moderateCount: number;
}

export function ManagerAttendanceAbsenteeToolbar({
  shift,
  shiftOptions = [],
  onShiftChange,
  alertStatusFilter,
  onAlertStatusChange,
  leaveStatusFilter,
  onLeaveStatusChange,
  searchQuery,
  onSearchChange,
  threshold,
  onThresholdChange,
  hasActiveFilters,
  onResetFilters,
  criticalCount,
  moderateCount,
}: ManagerAttendanceAbsenteeToolbarProps) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');

  const shiftLabel = (id: string) => {
    const map: Record<string, string> = {
      All: tUi('all_shifts'),
      Morning: tUi('morning'),
      Afternoon: tUi('afternoon'),
      Evening: tUi('evening'),
      Night: tUi('night'),
      'Full Day': tUi('full_day'),
    };
    return map[id] ?? id;
  };

  const alertLabel = (id: (typeof ABSENTEE_ALERT_FILTER_KEYS)[number]) => {
    const map = {
      all: tUi('alert_all'),
      pending: tUi('alert_pending'),
      notified: tUi('alert_notified'),
    };
    return map[id];
  };

  const leaveLabel = (id: (typeof ABSENTEE_LEAVE_FILTER_KEYS)[number]) => {
    const map = {
      all: tUi('leave_all'),
      unexcused_risk: tUi('leave_unexcused_risk'),
      on_leave: tUi('leave_on_leave'),
    };
    return map[id];
  };

  const thresholdLabel = (id: string) => {
    const map: Record<string, string> = {
      '3': tUi('threshold_3'),
      '5': tUi('threshold_5'),
      '7': tUi('threshold_7'),
      all: tUi('threshold_all'),
    };
    return map[id] ?? id;
  };

  return (
    <div className="flex flex-col gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:pb-0">
          <span className="text-xs font-semibold text-text-secondary shrink-0 mr-1">{tUi('filter_shift_label')}</span>
          {['All', ...shiftOptions.filter((opt) => opt !== 'All')].map((id) => {
            const isActive = shift === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onShiftChange(id)}
                className={`inline-flex min-h-11 items-center px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isActive
                    ? 'bg-primary border-primary text-on-primary shadow-card border font-bold'
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                }`}
              >
                {shiftLabel(id)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:pb-0 shrink-0">
          <span className="text-xs font-semibold text-text-secondary shrink-0 mr-1">{tUi('filter_alert_label')}</span>
          {ABSENTEE_ALERT_FILTER_KEYS.map((id) => {
            const isActive = alertStatusFilter === id;
            const activePill =
              id === 'pending'
                ? 'bg-warning border-warning text-on-warning shadow-card'
                : id === 'notified'
                  ? 'bg-success border-success text-on-success shadow-card'
                  : 'bg-primary border-primary text-on-primary shadow-card';
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onAlertStatusChange(id)}
                className={`inline-flex min-h-11 items-center px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isActive
                    ? `${activePill} border shadow-card font-bold`
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                }`}
              >
                {alertLabel(id)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:pb-0 shrink-0">
          <span className="text-xs font-semibold text-text-secondary shrink-0 mr-1">{tUi('filter_status_label')}</span>
          {ABSENTEE_LEAVE_FILTER_KEYS.map((id) => {
            const isActive = leaveStatusFilter === id;
            const activePill =
              id === 'unexcused_risk'
                ? 'bg-danger border-danger text-on-danger shadow-card'
                : id === 'on_leave'
                  ? 'bg-info border-info text-on-info shadow-card'
                  : 'bg-primary border-primary text-on-primary shadow-card';
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onLeaveStatusChange(id)}
                className={`inline-flex min-h-11 items-center px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isActive
                    ? `${activePill} border shadow-card font-bold`
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                }`}
              >
                {leaveLabel(id)}
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs text-text-secondary hover:text-danger-text hover:bg-danger-bg px-3 py-1.5 rounded-lg motion-safe:transition-colors cursor-pointer shrink-0"
              title={tUi('reset_filters_title')}
            >
              <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('reset_filters')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] flex items-center">
          <Search
            size={16}
            strokeWidth={2}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none z-10"
            aria-hidden="true"
          />
          <input
            maxLength={MANAGER_ATTENDANCE_ABSENTEE_LIMITS.SEARCH_MAX}
            id="absentee-search-input"
            name="absenteeSearch"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={tUi('search_placeholder')}
            aria-label={tUi('search_aria')}
            className="pl-10 pr-11 w-full min-h-11 text-xs rounded-xl bg-card border border-border py-2 text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-border-focus focus:border-primary motion-safe:transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-md hover:bg-surface-hover motion-safe:transition-colors cursor-pointer z-10"
              aria-label={tUi('clear_search')}
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 justify-between md:justify-end">
          <div className="flex items-center gap-1.5">
            <label htmlFor="absentee-threshold-select" className="text-xs text-text-secondary whitespace-nowrap">
              {tUi('threshold_label')}
            </label>
            <select
              id="absentee-threshold-select"
              name="absenteeThreshold"
              value={threshold}
              onChange={(e) => onThresholdChange(e.target.value)}
              className="min-h-11 rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus focus:border-primary cursor-pointer"
            >
              {ABSENTEE_THRESHOLD_KEYS.map((id) => (
                <option key={id} value={id}>
                  {thresholdLabel(id)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger">
              {tUi('critical_badge', { count: criticalCount })}
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
              {tUi('moderate_badge', { count: moderateCount })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
