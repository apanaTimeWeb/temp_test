'use client';
// RESPONSIBILITY: Render the dashboard reports KPI grid using semantic tokens and zero inline mock calculations.

import { ManagerDashboardReportsEmptyState } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/ManagerDashboardReportsEmptyState';
import type { ManagerDashboardReportsKpiCard } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { displayValue } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsDisplayValue';
import { getManagerReportsTrendTone } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsTrendTone';
import { CalendarCheck, Phone, TrendingDown, TrendingUp, UserPlus, Users, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

const icons: Record<string, LucideIcon> = {
  Users,
  CalendarCheck,
  UserPlus,
  Phone,
};

const getReportTheme = (icon: string) => {
  switch (icon) {
    case 'CalendarCheck':
      return {
        cardBg: 'mgr-reports-kpi-surface--emerald border-border shadow-card hover:border-success',
        iconBox: 'bg-success-bg border-border text-success-text',
        badge: 'bg-success-bg text-success-text border-border',
        valColor: 'text-success-text',
        titleColor: 'text-success-text',
        accent: 'text-success-text',
      };
    case 'UserPlus':
      return {
        cardBg: 'mgr-reports-kpi-surface--cyan border-border shadow-card hover:border-info',
        iconBox: 'bg-info-bg border-border text-info-text',
        badge: 'bg-info-bg text-info-text border-border',
        valColor: 'text-info-text',
        titleColor: 'text-info-text',
        accent: 'text-info-text',
      };
    case 'Phone':
      return {
        cardBg: 'mgr-reports-kpi-surface--amber border-border shadow-card hover:border-warning',
        iconBox: 'bg-warning-bg border-border text-warning-text',
        badge: 'bg-warning-bg text-warning-text border-border',
        valColor: 'text-warning-text',
        titleColor: 'text-warning-text',
        accent: 'text-warning-text',
      };
    default:
      return {
        cardBg: 'mgr-reports-kpi-surface--indigo border-border shadow-card hover:border-primary',
        iconBox: 'bg-primary-subtle border-border text-primary-text',
        badge: 'bg-primary-subtle text-primary-text border-border',
        valColor: 'text-primary-text',
        titleColor: 'text-primary-text',
        accent: 'text-primary-text',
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
        className="mgr-card p-6 text-body text-text-secondary text-center"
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
            className={`group relative overflow-hidden rounded-xl border p-5 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-1 flex flex-col justify-between ${theme.cardBg}`}
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <div className={`p-2.5 rounded-lg border shrink-0 motion-safe:transition-transform motion-safe:duration-fast motion-safe:group-hover:scale-105 ${theme.iconBox}`}>
                  <Icon size={18} strokeWidth={2} aria-hidden="true" />
                </div>

                {card.trend && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-badge font-semibold border border-border ${
                      tone === 'up'
                        ? 'bg-success-bg text-success-text'
                        : tone === 'down'
                          ? 'bg-danger-bg text-danger-text'
                          : 'bg-surface-highlight text-text-secondary'
                    }`}
                  >
                    {tone === 'up' && <TrendingUp size={18} strokeWidth={2} aria-hidden="true" />}
                    {tone === 'down' && <TrendingDown size={18} strokeWidth={2} aria-hidden="true" />}
                    <span>{displayValue(card.trend)}</span>
                  </span>
                )}
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-kpi font-extrabold tracking-tight tabular-nums ${theme.valColor}`}>
                    {displayValue(card.value)}
                  </p>
                  <span className={`text-badge font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border ${theme.badge}`}>
                    {dateRange}
                  </span>
                </div>
                <p className={`text-caption font-semibold uppercase tracking-wider mt-1.5 ${theme.titleColor}`}>
                  {displayValue(card.title)}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
