'use client';

import { ButtonLoader } from '@/app/frontend_manager/components/ManagerLoader';
import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { readBrowserStorageItem } from '@/lib/browserStorage';
import { CalendarRange,Clock,IndianRupee,Plus,QrCode,RotateCw,TrendingUp,UserPlus,Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export type DashboardTimeRange = 'today' | 'this_week' | 'this_month' | 'custom';

export interface ManagerDashboardOverviewHeaderBarProps {
  currentDateStr: string;
  isFetching: boolean;
  onRefresh: () => void;
  timeRange: DashboardTimeRange;
  onTimeRangeChange: (range: DashboardTimeRange) => void;
  customStartDate: string;
  onCustomStartDateChange: (val: string) => void;
  customEndDate: string;
  onCustomEndDateChange: (val: string) => void;
  branchName?: string;
  liveHeadcount?: number;
  totalCapacity?: number;
}

export function ManagerDashboardOverviewHeaderBar({
  currentDateStr,
  isFetching,
  onRefresh,
  timeRange,
  onTimeRangeChange,
  customStartDate,
  onCustomStartDateChange,
  customEndDate,
  onCustomEndDateChange,
  branchName,
  liveHeadcount = 42,
  totalCapacity = 60,
}: ManagerDashboardOverviewHeaderBarProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');
  const [managerName, setManagerName] = useState('Manager');
  useEffect(() => {
    try {
      const stored = readBrowserStorageItem('user');
      if (stored.available && stored.value) {
        const parsed = JSON.parse(stored.value) as { displayName?: unknown; name?: unknown };
        const resolved =
          typeof parsed?.displayName === 'string' && parsed.displayName.trim()
            ? parsed.displayName.trim()
            : typeof parsed?.name === 'string' && parsed.name.trim()
              ? parsed.name.trim()
              : '';
        if (resolved) setManagerName(resolved);
      }
    } catch {
      // safe fallback
    }
  }, []);
  const occupancyPct = Math.round((liveHeadcount / totalCapacity) * 100);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 motion-safe:animate-pulse" />
              Live Operations Active
            </span>
            {/* Real-Time Live Headcount Badge */}
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30"
              title="Real-time inside library study hall"
            >
              <Users size={12} className="text-indigo-600 dark:text-indigo-400" />
              <span>In Hall Now: <strong>{liveHeadcount}</strong> Students ({occupancyPct}% Full)</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Daily Operations Overview
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Welcome back, {managerName} — real-time monitoring of study hall occupancy, student check-ins, and fee collections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-surface-hover hover:border-primary motion-safe:transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
            title="Refresh dashboard KPIs"
          >
            {isFetching ? <ButtonLoader icon="layout-dashboard" /> : <RotateCw size={13} className="text-muted-foreground" />}
            <span>{isFetching ? 'Refreshing...' : 'Refresh'}</span>
          </button>
          <Link
            href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.REPORTS}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-xs motion-safe:transition-all hover:scale-[1.02] cursor-pointer"
          >
            <TrendingUp size={14} />
            <span>{tManagerUi('view_reports')}</span>
          </Link>
        </div>
      </div>

      {/* One-Click Quick Action Buttons Strip */}
      <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground mr-1">
            Quick Actions:
          </span>
          <Link
            href="/frontend_manager/manager_members/members_new_admission"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm shadow-slate-200/60 dark:shadow-indigo-950/40 motion-safe:transition-all hover:scale-[1.02] cursor-pointer"
          >
            <UserPlus size={13} />
            <span>+ New Admission</span>
          </Link>
          <Link
            href="/frontend_manager/manager_members/members_enquiries?view=add"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 text-xs font-semibold motion-safe:transition-all cursor-pointer"
          >
            <Plus size={13} />
            <span>+ New Enquiry</span>
          </Link>
          <Link
            href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.FINANCE_COLLECT_FEE}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 text-xs font-semibold motion-safe:transition-all cursor-pointer"
          >
            <IndianRupee size={13} />
            <span>Collect Fee</span>
          </Link>
          <Link
            href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.ENGAGEMENT_QR_SCANNER}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30 hover:bg-purple-500/25 text-xs font-semibold motion-safe:transition-all cursor-pointer"
          >
            <QrCode size={13} />
            <span>Scan QR / Attendance</span>
          </Link>
        </div>
      </div>

      {/* Global Time Horizon Filter Bar */}
      <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Clock size={13} className="text-primary" />
            Time Horizon:
          </span>
          <div className="inline-flex items-center rounded-xl bg-surface-highlight border border-border p-1 gap-1">
            <button
              type="button"
              onClick={() => onTimeRangeChange('today')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                timeRange === 'today'
                  ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onTimeRangeChange('this_week')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                timeRange === 'this_week'
                  ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover'
              }`}
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => onTimeRangeChange('this_month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                timeRange === 'this_month'
                  ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover'
              }`}
            >
              This Month
            </button>
            <button
              type="button"
              onClick={() => onTimeRangeChange('custom')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold motion-safe:transition-all cursor-pointer flex items-center gap-1.5 ${
                timeRange === 'custom'
                  ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover'
              }`}
            >
              <CalendarRange size={13} />
              <span>Custom Range</span>
            </button>
          </div>
        </div>

        {timeRange === 'custom' ? (
          <div className="flex items-center gap-2 bg-card border border-primary p-1.5 rounded-xl text-xs shadow-xs motion-safe:animate-in fade-in motion-safe:duration-base">
            <span className="text-muted-foreground font-medium pl-1">From:</span>
            <input maxLength={100}
              type="date"
              value={customStartDate}
              onChange={(e) => onCustomStartDateChange(e.target.value)}
              className="rounded-lg bg-surface-highlight border border-border px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <span className="text-muted-foreground font-medium">To:</span>
            <input maxLength={100}
              type="date"
              value={customEndDate}
              onChange={(e) => onCustomEndDateChange(e.target.value)}
              className="rounded-lg bg-surface-highlight border border-border px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        ) : (
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-primary" />
            <span>
              Showing {timeRange === 'today' ? "today's live operations" : timeRange === 'this_week' ? 'current week (7 days)' : 'current month (30 days)'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

