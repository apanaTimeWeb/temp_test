'use client';
// RESPONSIBILITY: Render the dashboard reports kpi grid component within the components feature. It does not own backend persistence or cross-feature business logic.
import { ManagerDashboardReportsEmptyState } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/ManagerDashboardReportsEmptyState';
import type { ManagerDashboardReportsKpiCard } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { getManagerReportsTrendTone } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsTrendTone';
import { CalendarCheck,Phone,TrendingDown,TrendingUp,UserPlus,Users,type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

const icons: Record<string, LucideIcon> = {
  Users,
  CalendarCheck,
  UserPlus,
  Phone,
};

const getReportTheme = (icon: string) => {
  switch (icon) {
    case 'Users':
      return {
        cardBg: 'mgr-reports-kpi-surface--indigo border-primary/40 shadow-lg hover:border-primary/60',
        iconBox: 'bg-primary/20 border-primary/40 text-primary',
        badge: 'bg-primary/20 text-primary border-primary/40',
        valColor: 'text-primary',
        titleColor: 'text-primary',
        strokeClass: 'text-primary',
        accent: 'text-primary',
        glow: 'bg-primary/20 group-hover:bg-primary/30',
      };
    case 'CalendarCheck':
      return {
        cardBg: 'mgr-reports-kpi-surface--emerald border-success/40 shadow-lg hover:border-success/60',
        iconBox: 'bg-success/20 border-success/40 text-success',
        badge: 'bg-success/20 text-success border-success/40',
        valColor: 'text-success',
        titleColor: 'text-success',
        strokeClass: 'text-success',
        accent: 'text-success',
        glow: 'bg-success/20 group-hover:bg-success/30',
      };
    case 'UserPlus':
      return {
        cardBg: 'mgr-reports-kpi-surface--cyan border-info/40 shadow-lg hover:border-info/60',
        iconBox: 'bg-info/20 border-info/40 text-info',
        badge: 'bg-info/20 text-info border-info/40',
        valColor: 'text-info',
        titleColor: 'text-info',
        strokeClass: 'text-info',
        accent: 'text-info',
        glow: 'bg-info/20 group-hover:bg-info/30',
      };
    case 'Phone':
      return {
        cardBg: 'mgr-reports-kpi-surface--amber border-warning/40 shadow-lg hover:border-warning/60',
        iconBox: 'bg-warning/20 border-warning/40 text-warning',
        badge: 'bg-warning/20 text-warning border-warning/40',
        valColor: 'text-warning',
        titleColor: 'text-warning',
        strokeClass: 'text-warning',
        accent: 'text-warning',
        glow: 'bg-warning/20 group-hover:bg-warning/30',
      };
    default:
      return {
        cardBg: 'mgr-reports-kpi-surface--indigo border-primary/40 shadow-lg hover:border-primary/60',
        iconBox: 'bg-primary/20 border-primary/40 text-primary',
        badge: 'bg-primary/20 text-primary border-primary/40',
        valColor: 'text-primary',
        titleColor: 'text-primary',
        strokeClass: 'text-primary',
        accent: 'text-primary',
        glow: 'bg-primary/20 group-hover:bg-primary/30',
      };
  }
};

export function ManagerDashboardReportsKpiGrid({
  cards,
  dateRange = 'This Month',
}: {
  cards: ManagerDashboardReportsKpiCard[];
  dateRange?: string;
}) {
  const tManagerUi = useTranslations('manager.manager_reports.ui');

  if (cards.length === 0) {
    return (
      <ManagerDashboardReportsEmptyState
        className="mgr-card p-6 text-sm text-secondary text-center"
        testId="manager-reports-kpi-empty"
      >
        {tManagerUi('no_report_data_available')}
      </ManagerDashboardReportsEmptyState>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = icons[card.icon] || Users;
        const tone = card.trend ? getManagerReportsTrendTone(card.trend) : 'neutral';
        const theme = getReportTheme(card.icon);

        return (
          <div
            key={card.title}
            className={`group relative overflow-hidden rounded-2xl border p-5 shadow-lg motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:shadow-xl flex flex-col justify-between ${theme.cardBg}`}
          >
            {/* Glowing Orb */}
            <div className={`pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 rounded-full blur-2xl motion-safe:transition-all motion-safe:duration-xslow ${theme.glow}`} />

            {/* Decorative Sparkline */}
            <svg aria-hidden="true" className={`pointer-events-none absolute right-0 bottom-0 h-16 w-36 opacity-25 overflow-visible motion-safe:transition-opacity motion-safe:duration-slow group-hover:opacity-40 ${theme.strokeClass}`} viewBox="0 0 150 40" fill="none">
              <path d="M0,32 Q15,18 55,24 T95,14 T130,20 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <div className={`p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs ${theme.iconBox}`}>
                  <Icon size={20} strokeWidth={2.2} />
                </div>

                {card.trend && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      tone === 'up'
                        ? 'bg-success/15 text-success border border-success/30'
                        : tone === 'down'
                        ? 'bg-danger/15 text-danger border border-danger/30'
                        : 'bg-surface-highlight text-secondary border border-border'
                    }`}
                  >
                    {tone === 'up' && <TrendingUp size={11} strokeWidth={2.5} />}
                    {tone === 'down' && <TrendingDown size={11} strokeWidth={2.5} />}
                    {card.trend}
                  </span>
                )}
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-sans tabular-nums ${theme.valColor}`}>
                    {card.value}
                  </p>
                  <span className={`text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border ${theme.badge}`}>
                    [{dateRange}]
                  </span>
                </div>
                <p className={`text-xs font-semibold uppercase tracking-wider mt-1.5 ${theme.titleColor}`}>
                  {card.title}
                </p>
              </div>
            </div>

            <div className="mt-3.5 pt-3 border-t border-border/50 flex items-center justify-between text-micro text-secondary relative z-10">
              <span>Verified {dateRange} Metric</span>
              <span className={`${theme.accent} font-medium`}>Synced</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
