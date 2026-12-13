/** Responsibility: SuperadminBillingInvoicesKpiCards; module-owned presentation component for billing_overview. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminBillingInvoicesKpiCards formatting/filtering -> accessible feature presentation; persistence stays at the leaf API boundary. */
'use client';

import { useLocale, useTranslations } from 'next-intl';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { AlertCircle, CheckCircle, CreditCard, TrendingUp } from 'lucide-react';
import { SUPERADMIN_BILLING_SAMPLE_OVERVIEW_KPIS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/mocks/fixtures/SuperadminBillingInvoicesSampleMockFixtures';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesFormatters';

/** Renders billing's illustrative KPI cards with Cyber-Luxury styling from minor-unit preview fixtures. */
export default function SuperadminBillingInvoicesKpiCards() {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const { lifetimeCollectionsMinor, overduePaymentsMinor, nextPayoutMinor, currencyCode } = isFrontendDemoModeEnabled()
    ? SUPERADMIN_BILLING_SAMPLE_OVERVIEW_KPIS
    : { lifetimeCollectionsMinor: 0, overduePaymentsMinor: 0, nextPayoutMinor: 0, currencyCode: 'INR' };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mb-6">
      {/* 1. Lifetime Collections */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-success-text">
            {tCopy('COPY.SAMPLE_SAAS_REVENUE')}
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
            <TrendingUp size={18} />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-text-primary tracking-tight font-mono">
          {FormatCurrency(lifetimeCollectionsMinor, currencyCode, locale)}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-success-text font-semibold bg-success-bg px-2.5 py-0.5 rounded-full border border-border">
            <CheckCircle size={12} /> {tCopy('COPY.ILLUSTRATIVE_LIFETIME_COLLECTIONS')}
          </span>
          <span className="text-xs text-text-secondary font-medium">99.4% Success Rate</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-input">
          <div className="h-full sa-w-92 bg-success" />
        </div>
      </div>

      {/* 2. Pending / Overdue Invoices */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-danger-text">
            {tCopy('COPY.SAMPLE_PENDING_INVOICES')}
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-danger-bg text-danger-text">
            <AlertCircle size={18} />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-danger-text tracking-tight font-mono">
          {FormatCurrency(overduePaymentsMinor, currencyCode, locale)}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-danger-text font-semibold bg-danger-bg px-2.5 py-0.5 rounded-full border border-border">
            <AlertCircle size={12} /> {tCopy('COPY.ILLUSTRATIVE_OVERDUE_PAYMENTS')}
          </span>
          <span className="text-xs text-warning-text font-medium">Dunning Active</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-input">
          <div className="h-full sa-w-18 bg-danger" />
        </div>
      </div>

      {/* 3. Next Automated Payout */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-info-text">
            {tCopy('COPY.SAMPLE_NEXT_PAYOUT')}
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-info-bg text-info-text">
            <CreditCard size={18} />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-info-text tracking-tight font-mono">
          {FormatCurrency(nextPayoutMinor, currencyCode, locale)}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-info-text font-semibold bg-info-bg px-2.5 py-0.5 rounded-full border border-border">
            <CreditCard size={12} /> {tCopy('COPY.ILLUSTRATIVE_DATE_1_NOV')}
          </span>
          <span className="text-xs text-text-secondary font-medium">Scheduled Batch</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-input">
          <div className="h-full sa-w-64 bg-info" />
        </div>
      </div>
    </div>
  );
}
