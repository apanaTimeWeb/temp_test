'use client';
// RESPONSIBILITY: Owns the AdminDashboardOverviewMain presentation responsibility for the dashboard_overview module. It does not own cross-module business logic or API transport.
import AdminDashboardBranchLeaderboard,{
type AdminDashboardTimeRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardBranchLeaderboard';
import { AdminDashboardOverviewDestinations } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOverviewDestinations';
import { AdminDashboardOperationsPulse } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOperationsPulse';
import { AdminDashboardOverviewKpis } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOverviewKpis';
import { ADMIN_DASHBOARD_DESTINATIONS } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/AdminDashboardOverviewConstants';
import { useAdminDashboardOverviewData } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardOverviewData';
import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';
import {
  Armchair,
  Building2,
  Clock,
  CreditCard,
  LayoutGrid,
  Receipt,
  RefreshCw,
  Users,
  WalletCards,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

const VALID_RANGES = new Set<AdminDashboardTimeRange>(['today', 'this_week', 'this_month', 'custom']);

/**
 * Renders the canonical dashboard landing page for the multi-library Admin.
 * Combines high-level executive multi-branch indicators with primary workspaces.
 */
export default function AdminDashboardOverviewMain() {
  const t = useTranslations('ADMIN_DASHBOARD');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawRange = searchParams.get('range') as AdminDashboardTimeRange | null;
  const [timeRange, setTimeRange] = useState<AdminDashboardTimeRange>(rawRange && VALID_RANGES.has(rawRange) ? rawRange : 'this_month');
  const [customStartDate, setCustomStartDate] = useState(searchParams.get('from') ?? '');
  const [customEndDate, setCustomEndDate] = useState(searchParams.get('to') ?? '');

  useEffect(() => {
    const next = new URLSearchParams(searchParams.toString());
    if (timeRange !== 'this_month') next.set('range', timeRange); else next.delete('range');
    if (timeRange === 'custom' && customStartDate) next.set('from', customStartDate); else next.delete('from');
    if (timeRange === 'custom' && customEndDate) next.set('to', customEndDate); else next.delete('to');
    const nextStr = next.toString();
    const curStr = searchParams.toString();
    if (nextStr !== curStr) {
      router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
    }
  }, [timeRange, customStartDate, customEndDate, pathname, router, searchParams]);

  const { isSyncing, isError, errorMessage, remoteOverview, rawMetrics, dynamicRevenue, handleSyncOverview } =
    useAdminDashboardOverviewData(timeRange, customStartDate, customEndDate);

  const periodLabel = timeRange === 'today' ? t('HORIZON_TODAY') : timeRange === 'this_week' ? t('HORIZON_THIS_WEEK') : timeRange === 'custom' ? t('HORIZON_CUSTOM_RANGE') : t('HORIZON_THIS_MONTH');

  const executiveKpis = [
    {
      id: 'kpi-branches',
      title: t('KPI_BRANCHES_TITLE'),
      periodBadge: periodLabel,
      value: rawMetrics.branches,
      subtext: rawMetrics.branchesSub,
      Icon: Building2,
      theme: 'bg-info-bg text-info-text border border-info',
    },
    {
      id: 'kpi-members',
      title: t('KPI_MEMBERS_TITLE'),
      periodBadge: periodLabel,
      value: rawMetrics.members,
      subtext: rawMetrics.membersSub,
      Icon: Users,
      theme: 'bg-success-bg text-success-text border border-success',
    },
    {
      id: 'kpi-occupancy',
      title: t('KPI_OCCUPANCY_TITLE'),
      periodBadge: periodLabel,
      value: rawMetrics.occupancy,
      subtext: rawMetrics.occupancySub,
      Icon: Armchair,
      theme: 'bg-primary-subtle text-primary border border-border-focus',
    },
    {
      id: 'kpi-revenue',
      title: timeRange === 'today' ? t('KPI_REVENUE_TODAY') : timeRange === 'this_week' ? t('KPI_REVENUE_WEEK') : timeRange === 'custom' ? t('KPI_REVENUE_CUSTOM') : t('KPI_REVENUE_MONTH'),
      periodBadge: periodLabel,
      value: dynamicRevenue.value,
      subtext: dynamicRevenue.subtext,
      Icon: WalletCards,
      theme: 'bg-warning-bg text-warning-text border border-warning',
    },
  ];

  const timeHorizonOptions: Array<{ id: AdminDashboardTimeRange; label: string }> = [
    { id: 'today', label: t('HORIZON_TODAY') },
    { id: 'this_week', label: t('HORIZON_THIS_WEEK') },
    { id: 'this_month', label: t('HORIZON_THIS_MONTH') },
    { id: 'custom', label: t('HORIZON_CUSTOM_RANGE') },
  ];

  return (
    <div className="w-full space-y-6 text-text-primary">
      {isError && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={handleSyncOverview}
            className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{t('SYNC_CENTRAL_BTN')}</span>
          </button>
        </div>
      )}
      {/* ── Executive Header Banner ── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-colors space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text-primary">
              {t('LIBRARY_OVERVIEW_TITLE')}
            </h1>
          </div>

          {/* Right Header Fast Action */}
          <div className="flex items-center flex-wrap gap-2.5 sm:self-start lg:self-center">
            <button
              type="button"
              onClick={handleSyncOverview}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 min-h-11 px-4 rounded-xl border border-border bg-primary-subtle text-xs font-bold text-primary hover:bg-surface-hover motion-safe:transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
              title={t('SYNC_CENTRAL_TITLE')}
            >
              <RefreshCw size={14} className={isSyncing ? 'motion-safe:animate-spin text-primary' : 'text-primary'} aria-hidden="true" />
              <span>{isSyncing ? t('SYNCING_BTN') : t('SYNC_CENTRAL_BTN')}</span>
            </button>
          </div>
        </div>

        {/* ── Quick Administrative Actions Strip (Matching Manager Design) ── */}
        <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary mr-1">
              {t('QUICK_ACTIONS_LABEL')}
            </span>
            <Link
              href={ADMIN_ROUTES.MEMBERS_DIRECTORY}
              className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-colors cursor-pointer"
            >
              <Users size={13} aria-hidden="true" />
              <span>{t('QUICK_MEMBERS')}</span>
            </Link>
            <Link
              href={ADMIN_ROUTES.SEATS_MATRIX}
              className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-info-bg text-info-text border border-info hover:opacity-90 text-xs font-semibold motion-safe:transition-opacity cursor-pointer"
            >
              <LayoutGrid size={13} aria-hidden="true" />
              <span>{t('QUICK_SEAT_MATRIX')}</span>
            </Link>
            <Link
              href={ADMIN_ROUTES.FINANCE_PAYMENTS}
              className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-success-bg text-success-text border border-success hover:opacity-90 text-xs font-semibold motion-safe:transition-opacity cursor-pointer"
            >
              <CreditCard size={13} aria-hidden="true" />
              <span>{t('QUICK_FINANCE')}</span>
            </Link>
            <Link
              href={ADMIN_ROUTES.ACCOUNTS_DAILY_SETTLEMENT}
              className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-bg text-purple border border-border hover:opacity-90 text-xs font-semibold motion-safe:transition-opacity cursor-pointer"
            >
              <Receipt size={13} aria-hidden="true" />
              <span>{t('QUICK_SETTLEMENT')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Main Global Time Horizon Segmented Pill Bar ── */}
      <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-4 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Clock size={16} className="text-primary shrink-0" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            {t('ANALYTICS_HORIZON_LABEL')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented Time Horizon Pills */}
          <div className="inline-flex bg-input p-1 rounded-xl border border-border flex-wrap gap-1">
            {timeHorizonOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={timeRange === opt.id}
                onClick={() => setTimeRange(opt.id)}
                className={`min-h-11 px-3.5 py-1 text-xs font-bold rounded-lg motion-safe:transition-colors cursor-pointer ${
                  timeRange === opt.id
                    ? 'bg-primary text-on-primary shadow-card'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Custom Date Range Picker */}
          {timeRange === 'custom' && (
            <div className="flex items-center gap-2 flex-wrap text-xs bg-card p-1.5 rounded-xl border border-border">
              <label className="flex items-center gap-1.5 text-text-secondary">
                <span className="text-xs font-semibold">{t('DATE_FROM')}</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="min-h-11 px-2.5 py-1 bg-input border border-border rounded-lg text-xs text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus"
                />
              </label>
              <label className="flex items-center gap-1.5 text-text-secondary">
                <span className="text-xs font-semibold">{t('DATE_TO')}</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="min-h-11 px-2.5 py-1 bg-input border border-border rounded-lg text-xs text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus"
                />
              </label>
              {(customStartDate || customEndDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomStartDate('');
                    setCustomEndDate('');
                  }}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center p-1 text-text-secondary hover:text-danger-text rounded motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  aria-label={t('CLEAR_CUSTOM_DATES')}
                  title={t('CLEAR_CUSTOM_DATES')}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Executive Multi-Branch Overview KPI Cards ── */}
      <AdminDashboardOverviewKpis kpis={executiveKpis} sectionLabel={t('KPI_SECTION_LABEL')} />

      {/* ── Network Operations & Action Pulse ── */}
      <AdminDashboardOperationsPulse remoteOverview={remoteOverview} />

      {/* ── Multi-Branch Comparative Analytics & Benchmarking Leaderboard ── */}
      <AdminDashboardBranchLeaderboard
        timeRange={timeRange}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
      />

      {/* ── Core Operational Workspace Hubs ── */}
      <AdminDashboardOverviewDestinations
        destinations={ADMIN_DASHBOARD_DESTINATIONS}
        sectionLabel={t('LIBRARY_DESTINATIONS')}
        openLabel={t('LIBRARY_OPEN_DESTINATION')}
        getTitle={(key) => t(`LIBRARY_${key}_TITLE`)}
        getUnavailable={(key) => t(`LIBRARY_${key}_UNAVAILABLE`)}
      />

      <aside
        role="status"
        className="sr-only"
      >
        <h2>
          {t('LIBRARY_DATA_PENDING_TITLE')}
        </h2>
        <p>{t('LIBRARY_DATA_PENDING_DESCRIPTION')}</p>
      </aside>
    </div>
  );
}
