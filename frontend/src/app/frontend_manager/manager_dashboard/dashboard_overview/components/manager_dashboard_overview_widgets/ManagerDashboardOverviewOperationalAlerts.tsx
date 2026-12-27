'use client';
// RESPONSIBILITY: Render urgent operational attention counts from live API data using centralized route constants.

import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import type { ManagerDashboardOverviewOperationalAlertsProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { ArrowRight, ShieldAlert, Users, UserX, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

export function ManagerDashboardOverviewOperationalAlerts({
  dropoutRiskCount,
  facilityTicketsCount,
  hotLeadsCount,
  timeRangeLabel,
}: ManagerDashboardOverviewOperationalAlertsProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');
  const hasData =
    typeof dropoutRiskCount === 'number' &&
    typeof facilityTicketsCount === 'number' &&
    typeof hotLeadsCount === 'number';
  const totalCount = hasData ? dropoutRiskCount + facilityTicketsCount + hotLeadsCount : 0;

  return (
    <section
      aria-labelledby="manager-operational-alerts-heading"
      className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-base flex flex-col justify-between h-full"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-danger-bg border border-border text-danger-text flex items-center justify-center font-bold shrink-0">
              <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="manager-operational-alerts-heading" className="text-section-title font-bold text-text-primary">
                  {tManagerUi('ops_attention_title')}
                </h2>
                {timeRangeLabel && (
                  <span className="text-badge font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-surface-highlight text-primary-text border border-border">
                    {timeRangeLabel}
                  </span>
                )}
              </div>
              <p className="text-caption text-text-secondary">{tManagerUi('ops_attention_subtitle')}</p>
            </div>
          </div>

          {hasData && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-badge font-semibold bg-danger-bg text-danger-text border border-border">
              {tManagerUi('ops_action_items_count', { count: totalCount })}
            </span>
          )}
        </div>

        {!hasData ? (
          <p className="py-6 text-center text-caption text-text-secondary" role="status">
            {tManagerUi('ops_unavailable')}
          </p>
        ) : (
          <div className="space-y-3">
            <Link
              href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.ENGAGEMENT_ABSENTEE_REPORT}
              className="group block p-3 rounded-lg border border-border bg-surface-highlight hover:border-danger hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-md bg-danger-bg text-danger-text border border-border flex items-center justify-center shrink-0 mt-0.5">
                    <UserX size={18} strokeWidth={2} aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-caption font-bold text-text-primary">
                        {tManagerUi('ops_consecutive_absentees', { count: dropoutRiskCount })}
                      </span>
                      <span className="text-badge font-semibold bg-danger-bg text-danger-text px-1.5 py-0.5 rounded border border-border">
                        {tManagerUi('ops_dropout_risk')}
                      </span>
                    </div>
                    <p className="text-badge text-text-secondary mt-0.5">{tManagerUi('ops_dropout_desc')}</p>
                  </div>
                </div>
                <ArrowRight size={18} strokeWidth={2} className="text-text-secondary group-hover:text-danger-text motion-safe:transition-all shrink-0 mt-1" aria-hidden="true" />
              </div>
            </Link>

            <Link
              href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.COMMUNICATION_COMPLAINTS}
              className="group block p-3 rounded-lg border border-border bg-surface-highlight hover:border-warning hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-md bg-warning-bg text-warning-text flex items-center justify-center shrink-0 mt-0.5 border border-border">
                    <Wrench size={18} strokeWidth={2} aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-caption font-bold text-text-primary">
                        {tManagerUi('ops_facility_tickets', { count: facilityTicketsCount })}
                      </span>
                      <span className="text-badge font-semibold bg-warning-bg text-warning-text px-1.5 py-0.5 rounded border border-border">
                        {tManagerUi('ops_pending_ops')}
                      </span>
                    </div>
                    <p className="text-badge text-text-secondary mt-0.5">{tManagerUi('ops_facility_desc')}</p>
                  </div>
                </div>
                <ArrowRight size={18} strokeWidth={2} className="text-text-secondary group-hover:text-warning-text motion-safe:transition-all shrink-0 mt-1" aria-hidden="true" />
              </div>
            </Link>

            <Link
              href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.CRM_ENQUIRIES}
              className="group block p-3 rounded-lg border border-border bg-surface-highlight hover:border-info hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-md bg-info-bg text-info-text flex items-center justify-center shrink-0 mt-0.5 border border-border">
                    <Users size={18} strokeWidth={2} aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-caption font-bold text-text-primary">
                        {tManagerUi('ops_hot_leads', { count: hotLeadsCount })}
                      </span>
                      <span className="text-badge font-semibold bg-info-bg text-info-text px-1.5 py-0.5 rounded border border-border">
                        {tManagerUi('ops_follow_up')}
                      </span>
                    </div>
                    <p className="text-badge text-text-secondary mt-0.5">{tManagerUi('ops_hot_leads_desc')}</p>
                  </div>
                </div>
                <ArrowRight size={18} strokeWidth={2} className="text-text-secondary group-hover:text-info-text motion-safe:transition-all shrink-0 mt-1" aria-hidden="true" />
              </div>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
