'use client';
// RESPONSIBILITY: Renders executive multi-branch KPI cards and matching CLS-stable loading skeletons.
import { ADMIN_DASHBOARD_KPI_SKELETON_KEYS } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';
import type {
  AdminDashboardExecutiveKpiItem,
  AdminDashboardKpiThemeConfig,
  AdminDashboardOverviewKpisProps,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { displayValue } from '@/lib/display_value';
import { TrendingUp } from 'lucide-react';

export type { AdminDashboardExecutiveKpiItem };

function generateSparkline(title: string): string {
  return `M0,32 Q${15 + (title.length % 10)},${42 - (title.length % 15)} ${35 + (title.length % 10)},22 T${75 + (title.length % 10)},26 T${115 + (title.length % 10)},12 T150,6`;
}

function getKpiTheme(id: string): AdminDashboardKpiThemeConfig {
  const key = id.toLowerCase();
  if (key.includes('member')) {
    return {
      cardBorderBg: 'admin-kpi-surface--success',
      iconBox: 'bg-success-bg border-success',
      iconColor: 'text-success-text',
      strokeColor: 'var(--chart-success)',
      badgeBg: 'bg-success-bg border-success text-success-text',
      trendColor: 'text-success-text',
    };
  }
  if (key.includes('revenue')) {
    return {
      cardBorderBg: 'admin-kpi-surface--warning',
      iconBox: 'bg-warning-bg border-warning',
      iconColor: 'text-warning-text',
      strokeColor: 'var(--chart-warning)',
      badgeBg: 'bg-warning-bg border-warning text-warning-text',
      trendColor: 'text-warning-text',
    };
  }
  if (key.includes('occupancy')) {
    return {
      cardBorderBg: 'admin-kpi-surface--info',
      iconBox: 'bg-info-bg border-info',
      iconColor: 'text-info-text',
      strokeColor: 'var(--chart-info)',
      badgeBg: 'bg-info-bg border-info text-info-text',
      trendColor: 'text-info-text',
    };
  }
  if (key.includes('expense') || key.includes('due')) {
    return {
      cardBorderBg: 'admin-kpi-surface--danger',
      iconBox: 'bg-danger-bg border-danger',
      iconColor: 'text-danger-text',
      strokeColor: 'var(--chart-danger)',
      badgeBg: 'bg-danger-bg border-danger text-danger-text',
      trendColor: 'text-danger-text',
    };
  }
  return {
    cardBorderBg: 'admin-kpi-surface--primary',
    iconBox: 'bg-primary-subtle border-border-focus',
    iconColor: 'text-primary-text',
    strokeColor: 'var(--chart-primary)',
    badgeBg: 'bg-primary-subtle border-border-focus text-primary-text',
    trendColor: 'text-primary-text',
  };
}

/**
 * Displays the 4 executive KPI cards with responsive grid reflow,
 * wrapping-safe typography for 2x localized copy, and matching skeleton states.
 */
export function AdminDashboardOverviewKpis({
  kpis,
  sectionLabel,
  isLoading = false,
  loadingLabel = 'Loading KPIs',
}: AdminDashboardOverviewKpisProps) {
  if (isLoading) {
    return (
      <section
        aria-label={sectionLabel}
        aria-busy="true"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
      >
        <span className="sr-only">{loadingLabel}</span>
        {ADMIN_DASHBOARD_KPI_SKELETON_KEYS.map((key) => (
          <div
            key={key}
            className="min-h-36 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-4"
            aria-hidden="true"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-2 w-2/3">
                <div className="h-4 w-3/4 rounded bg-skeleton-base motion-safe:animate-pulse" />
                <div className="h-5 w-1/2 rounded-full bg-skeleton-base motion-safe:animate-pulse" />
              </div>
              <div className="h-10 w-10 rounded-xl bg-skeleton-base motion-safe:animate-pulse shrink-0" />
            </div>
            <div className="h-8 w-1/2 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-3 w-2/3 rounded bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        ))}
      </section>
    );
  }

  return (
    <section
      aria-label={sectionLabel}
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
    >
      {kpis.map((kpi) => {
        const KpiIcon = kpi.Icon;
        const theme = getKpiTheme(kpi.id);
        const sparklinePath = generateSparkline(kpi.id);

        return (
          <article
            key={kpi.id}
            className={`group relative min-h-36 overflow-hidden rounded-2xl border p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-base hover:shadow-popover flex flex-col justify-between ${theme.cardBorderBg}`}
          >
            <svg
              aria-hidden="true"
              className="absolute bottom-0 end-0 w-36 h-20 opacity-20 group-hover:opacity-35 motion-safe:transition-opacity motion-safe:duration-xslow pointer-events-none"
              viewBox="0 0 150 45"
            >
              <path
                d={sparklinePath}
                fill="none"
                stroke={theme.strokeColor}
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>

            <div className="relative z-10 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-1.5 min-w-0">
                  <span className="text-xs sm:text-sm font-semibold text-text-secondary uppercase tracking-wider break-words line-clamp-2">
                    {kpi.title}
                  </span>
                  {kpi.periodBadge && (
                    <span
                      className={`self-start rounded-full px-2.5 py-0.5 text-xs font-bold border shadow-card ${theme.badgeBg}`}
                    >
                      {kpi.periodBadge}
                    </span>
                  )}
                </div>
                <div
                  className={`p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-fast motion-safe:group-hover:scale-110 shadow-card ${theme.iconBox}`}
                >
                  <KpiIcon
                    size={18}
                    strokeWidth={2}
                    className={theme.iconColor}
                    aria-hidden="true"
                  />
                </div>
              </div>
              <p className="mt-3 sm:mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary tabular-nums break-words">
                {displayValue(kpi.value)}
              </p>
              <p className="mt-1 text-xs text-text-secondary break-words line-clamp-2">
                {kpi.subtext}
              </p>
            </div>

            {kpi.trend ? (
              <div className="relative z-10 mt-3.5 pt-2.5 border-t border-border flex items-center gap-1.5">
                <TrendingUp
                  size={18}
                  strokeWidth={2}
                  className={theme.trendColor}
                  aria-hidden="true"
                />
                <span className={`text-xs font-semibold ${theme.trendColor}`}>{kpi.trend}</span>
              </div>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}
