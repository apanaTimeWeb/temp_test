'use client';
// RESPONSIBILITY: Render the live shift floor monitor bar from backend telemetry with empty fallback when unavailable.

import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import type { ManagerDashboardOverviewLiveShiftBarProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { displayValue } from '@/lib/display_value';
import { AlertTriangle, ArrowRight, Clock, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

const PERCENT_SCALE = 100;

export function ManagerDashboardOverviewLiveShiftBar({
  currentShiftName,
  shiftTiming,
  timeRemaining,
  activeOccupancy,
  totalCapacity,
  overstayCount,
  floorBreakdown,
  timeRangeLabel,
}: ManagerDashboardOverviewLiveShiftBarProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');

  if (!currentShiftName) {
    return (
      <section
        aria-label={tManagerUi('current_shift')}
        className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-card text-caption text-text-secondary"
      >
        {tManagerUi('shift_data_unavailable')}
      </section>
    );
  }

  const hasCapacity = typeof activeOccupancy === 'number' && typeof totalCapacity === 'number' && totalCapacity > 0;
  const occupancyPercentage = hasCapacity ? Math.round((activeOccupancy / totalCapacity) * PERCENT_SCALE) : 0;

  return (
    <section
      aria-label={tManagerUi('current_shift')}
      className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-card motion-safe:transition-all motion-safe:duration-base"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary-subtle border border-border text-primary-text flex items-center justify-center font-bold shrink-0">
            <Clock size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-caption font-bold uppercase tracking-wider text-primary-text">
                {tManagerUi('current_shift')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-badge font-semibold bg-success-bg text-success-text border border-border">
                <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
                {tManagerUi('live_active')}
              </span>
              {timeRangeLabel && (
                <span className="text-badge font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-surface-highlight text-primary-text border border-border">
                  {timeRangeLabel}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
              <h2 className="text-section-title font-extrabold text-text-primary tracking-tight">
                {displayValue(currentShiftName)}
              </h2>
              <span className="text-caption text-text-secondary font-medium">
                ({displayValue(shiftTiming)}) • <span className="font-semibold text-text-primary">{displayValue(timeRemaining)}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {hasCapacity && (
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-surface-highlight border border-border">
              <Users size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
              <div className="text-caption">
                <div className="flex items-center gap-1 font-bold text-text-primary">
                  <span className="text-body font-extrabold text-primary-text">{activeOccupancy}</span>
                  <span className="text-text-secondary font-normal">/ {totalCapacity}</span>
                  <span className="text-badge font-semibold text-success-text ms-1">
                    {tManagerUi('occupied_pct', { pct: occupancyPercentage })}
                  </span>
                </div>
                <p className="text-badge text-text-secondary flex items-center gap-1">
                  <span className="font-semibold text-text-primary">{tManagerUi('live_in_hall')}</span>
                  {floorBreakdown ? <span>• {floorBreakdown}</span> : null}
                </p>
              </div>
            </div>
          )}

          {typeof overstayCount === 'number' && overstayCount > 0 && (
            <Link
              href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.ENGAGEMENT_ATTENDANCE}
              className="group flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-warning-bg border border-border text-warning-text hover:border-warning motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <AlertTriangle size={18} strokeWidth={2} className="text-warning-text shrink-0" aria-hidden="true" />
              <div className="flex items-center gap-1.5 text-caption font-bold text-text-primary">
                <span>{tManagerUi('overstay_alerts', { count: overstayCount })}</span>
                <ArrowRight size={18} strokeWidth={2} className="text-warning-text motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
              </div>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
