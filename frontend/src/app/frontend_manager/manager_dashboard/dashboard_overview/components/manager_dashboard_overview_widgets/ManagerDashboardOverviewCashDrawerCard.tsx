'use client';
// RESPONSIBILITY: Render the branch cash drawer summary card from live API minor-unit figures without hardcoded defaults.

import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import type { ManagerDashboardOverviewCashDrawerCardProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { managerDashboardOverviewFormatCurrency } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewCurrency';
import { displayValue } from '@/lib/display_value';
import { AlertCircle, ArrowUpRight, CheckCircle2, QrCode, Wallet } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';

export function ManagerDashboardOverviewCashDrawerCard({
  cashInDrawerMinor,
  digitalCollectionsMinor,
  totalCollectionsMinor,
  currency = 'INR',
  currencyTotals,
  settlementStatus,
  timeRangeLabel,
}: ManagerDashboardOverviewCashDrawerCardProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');
  const locale = useLocale();

  const hasData =
    typeof cashInDrawerMinor === 'number' &&
    typeof digitalCollectionsMinor === 'number' &&
    typeof totalCollectionsMinor === 'number';

  return (
    <section
      aria-labelledby="manager-cash-drawer-heading"
      className="group relative overflow-hidden rounded-xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-base flex flex-col justify-between h-full"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-success-bg border border-border text-success-text flex items-center justify-center font-bold shrink-0">
              <Wallet size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="manager-cash-drawer-heading" className="text-section-title font-bold text-text-primary">
                  {tManagerUi('cash_drawer_title')}
                </h2>
                {timeRangeLabel && (
                  <span className="text-badge font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-success-bg text-success-text border border-border">
                    {timeRangeLabel}
                  </span>
                )}
              </div>
              <p className="text-caption text-text-secondary">{tManagerUi('cash_drawer_subtitle')}</p>
            </div>
          </div>

          {settlementStatus && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-badge font-semibold border border-border ${
                settlementStatus === 'verified'
                  ? 'bg-success-bg text-success-text'
                  : 'bg-warning-bg text-warning-text'
              }`}
            >
              {settlementStatus === 'verified' ? (
                <>
                  <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{tManagerUi('cash_drawer_reconciled')}</span>
                </>
              ) : (
                <>
                  <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{tManagerUi('cash_drawer_pending')}</span>
                </>
              )}
            </span>
          )}
        </div>

        {!hasData ? (
          <p className="py-6 text-center text-caption text-text-secondary" role="status">
            {tManagerUi('cash_drawer_unavailable')}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div className="p-3.5 rounded-lg bg-success-bg border border-border">
                <div className="flex items-center justify-between text-success-text mb-1">
                  <span className="text-caption font-medium">{tManagerUi('cash_drawer_physical_cash')}</span>
                  <Wallet size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />
                </div>
                <div className="text-section-title font-extrabold text-text-primary tracking-tight">
                  {displayValue(managerDashboardOverviewFormatCurrency(cashInDrawerMinor, currency, locale))}
                </div>
                <p className="text-badge text-success-text mt-0.5">{tManagerUi('cash_drawer_in_register')}</p>
              </div>

              <div className="p-3.5 rounded-lg bg-info-bg border border-border">
                <div className="flex items-center justify-between text-info-text mb-1">
                  <span className="text-caption font-medium">{tManagerUi('cash_drawer_upi_online')}</span>
                  <QrCode size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" />
                </div>
                <div className="text-section-title font-extrabold text-text-primary tracking-tight">
                  {displayValue(managerDashboardOverviewFormatCurrency(digitalCollectionsMinor, currency, locale))}
                </div>
                <p className="text-badge text-info-text mt-0.5">{tManagerUi('cash_drawer_instant_inflow')}</p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-warning-bg border border-border flex items-center justify-between text-caption mb-4">
              <span className="font-semibold text-warning-text">{tManagerUi('cash_drawer_total_inflow')}</span>
              <span className="font-extrabold text-warning-text text-body">
                {displayValue(managerDashboardOverviewFormatCurrency(totalCollectionsMinor, currency, locale))}
              </span>
            </div>
            {currencyTotals && currencyTotals.length > 1 && (
              <div className="space-y-1.5 mb-4" data-testid="manager-cash-drawer-multicurrency">
                {currencyTotals.map((entry) => (
                  <div
                    key={entry.currency}
                    className="flex items-center justify-between rounded-md border border-border bg-surface-highlight px-3 py-1.5 text-badge text-text-secondary"
                  >
                    <span className="font-semibold text-text-primary">{entry.currency}</span>
                    <span>{displayValue(managerDashboardOverviewFormatCurrency(entry.totalCollectionsMinor, entry.currency, locale))}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <div className="pt-3 border-t border-border flex justify-end">
        <Link
          href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.ACCOUNTS_DAILY_SETTLEMENT}
          className="inline-flex items-center gap-1 text-caption font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
        >
          <span>{tManagerUi('cash_drawer_open_settlement')}</span>
          <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
