'use client';

import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { Armchair, CalendarCheck, Clock, Layers } from 'lucide-react';
import { useTranslations } from 'next-intl';

function displayMetric(value: number | string | undefined | null): string {
  if (value === '' || value === null || value === undefined) return '—';
  return String(value);
}

/** Compact 4-card capacity, floors, daily shifts, and operating schedule KPI strip. */
export function ManagerSettingsBranchInfoKpis({ branchData }: { branchData: ManagerSettingsBranchInfoDraft }) {
  const tUi = useTranslations('manager.manager_branch_info.ui');

  return (
    <div
      data-testid="manager_settings_branch_info-kpis"
      className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
    >
      <div className="mgr-branch-kpi--amber group relative overflow-hidden rounded-2xl border border-warning p-4 sm:p-5 shadow-lg flex flex-col justify-between">
        <div className="flex items-center justify-between relative z-10 gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-warning-text">
            {tUi('total_seating_capacity')}
          </span>
          <div className="w-10 h-10 rounded-xl bg-warning-bg border border-warning text-warning-text flex items-center justify-center shrink-0 shadow-sm">
            <Armchair size={18} />
          </div>
        </div>
        <div className="mt-3 relative z-10">
          <p className="text-2xl sm:text-3xl font-extrabold text-text-primary font-mono tracking-tight">
            {displayMetric(branchData.totalSeatingCapacity)}
          </p>
          <p className="text-xs text-warning-text mt-1">
            {typeof branchData.liveSeatsCount === 'number'
              ? tUi('configured_seats_count', { count: branchData.liveSeatsCount })
              : tUi('seats')}
          </p>
        </div>
      </div>

      <div className="mgr-branch-kpi--purple group relative overflow-hidden rounded-2xl border border-primary p-4 sm:p-5 shadow-lg flex flex-col justify-between">
        <div className="flex items-center justify-between relative z-10 gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-text">
            {tUi('total_floors')}
          </span>
          <div className="w-10 h-10 rounded-xl bg-primary-subtle border border-primary text-primary-text flex items-center justify-center shrink-0 shadow-sm">
            <Layers size={18} />
          </div>
        </div>
        <div className="mt-3 relative z-10">
          <p className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
            {displayMetric(branchData.totalFloors)}
          </p>
          <p className="text-xs text-primary-text mt-1">{tUi('floors')}</p>
        </div>
      </div>

      <div className="mgr-branch-kpi--sky group relative overflow-hidden rounded-2xl border border-info p-4 sm:p-5 shadow-lg flex flex-col justify-between">
        <div className="flex items-center justify-between relative z-10 gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-info-text">
            {tUi('total_shifts')}
          </span>
          <div className="w-10 h-10 rounded-xl bg-info-bg border border-info text-info-text flex items-center justify-center shrink-0 shadow-sm">
            <Clock size={18} />
          </div>
        </div>
        <div className="mt-3 relative z-10">
          <p className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
            {displayMetric(branchData.totalShifts)}
          </p>
          <p className="text-xs text-info-text mt-1">{tUi('shifts')}</p>
        </div>
      </div>

      <div className="mgr-branch-kpi--emerald group relative overflow-hidden rounded-2xl border border-success p-4 sm:p-5 shadow-lg flex flex-col justify-between">
        <div className="flex items-center justify-between relative z-10 gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-success-text">
            {tUi('working_hours')}
          </span>
          <div className="w-10 h-10 rounded-xl bg-success-bg border border-success text-success-text flex items-center justify-center shrink-0 shadow-sm">
            <CalendarCheck size={18} />
          </div>
        </div>
        <div className="mt-3 relative z-10">
          <p className="text-sm sm:text-base font-extrabold text-success-text tracking-tight truncate" title={branchData.workingHours}>
            {branchData.workingHours || '—'}
          </p>
          <p className="text-xs text-success-text mt-1">
            {branchData.weeklyHolidays?.trim()
              ? tUi('weekly_holiday_closed', { days: branchData.weeklyHolidays.trim() })
              : tUi('working_days')}
          </p>
        </div>
      </div>
    </div>
  );
}
