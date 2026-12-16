/** Responsibility: SuperadminBillingInvoicesKpiCards; module-owned presentation component for billing_overview. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminBillingInvoicesKpiCards formatting/filtering -> accessible feature presentation; persistence stays at the leaf API boundary. */
'use client';

import { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { AlertCircle, CheckCircle, CreditCard, TrendingUp } from 'lucide-react';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesFormatters';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';

interface Props {
  invoices?: SuperadminBillingInvoiceSample[];
}

/** Renders billing KPI cards computed from live invoice records. */
export default function SuperadminBillingInvoicesKpiCards({ invoices = [] }: Props) {
  const locale = useLocale();
  const currencyCode = 'INR';

  const {
    lifetimeCollectionsMinor,
    overduePaymentsMinor,
    nextPayoutMinor,
    overdueCount,
    pendingCount,
    paidBarWidth,
    overdueBarWidth,
    pendingBarWidth,
    successRateText,
  } = useMemo(() => {
    let collected = 0;
    let overdue = 0;
    let pending = 0;
    let paid = 0;
    let overdueCnt = 0;
    let pendingCnt = 0;

    for (const inv of invoices) {
      if (inv.status === 'Paid' || inv.status === 'Partially Paid') {
        collected += Math.round((inv.paidAmount ?? inv.amount ?? 0) * 100);
        if (inv.status === 'Paid') paid += 1;
      }
      if (inv.status === 'Overdue' || inv.status === 'Failed') {
        overdue += Math.round((inv.balanceDue ?? inv.amount ?? 0) * 100);
        overdueCnt += 1;
      }
      if (inv.status === 'Pending') {
        pending += Math.round((inv.balanceDue ?? inv.amount ?? 0) * 100);
        pendingCnt += 1;
      }
    }

    const totalCount = invoices.length;
    const rate = totalCount > 0 ? Math.round((paid / totalCount) * 1000) / 10 : 0;
    const clampPct = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
    return {
      lifetimeCollectionsMinor: collected,
      overduePaymentsMinor: overdue,
      nextPayoutMinor: pending,
      overdueCount: overdueCnt,
      pendingCount: pendingCnt,
      paidBarWidth: clampPct(rate),
      overdueBarWidth: totalCount > 0 ? clampPct((overdueCnt / totalCount) * 100) : 0,
      pendingBarWidth: totalCount > 0 ? clampPct((pendingCnt / totalCount) * 100) : 0,
      successRateText: `${rate}% Paid (${paid}/${totalCount})`,
    };
  }, [invoices]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mb-6">
      {/* 1. Lifetime Collections */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-success-text">
            Collected SaaS Revenue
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
            <CheckCircle size={12} /> Verified Collections
          </span>
          <span className="text-xs text-text-secondary font-medium">{successRateText}</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-input">
          <div className={`h-full sa-w-${paidBarWidth} bg-success`} />
        </div>
      </div>

      {/* 2. Pending / Overdue Invoices */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-danger-text">
            Overdue & Failed Invoices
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
            <AlertCircle size={12} /> Dunning & Recovery
          </span>
          <span className="text-xs text-warning-text font-medium">{overdueCount} Overdue</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-input">
          <div className={`h-full sa-w-${overdueBarWidth} bg-danger`} />
        </div>
      </div>

      {/* 3. Pending Automated Settlements */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-info-text">
            Pending Collections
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
            <CreditCard size={12} /> Awaiting Gateway Capture
          </span>
          <span className="text-xs text-text-secondary font-medium">{pendingCount} Pending</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-input">
          <div className={`h-full sa-w-${pendingBarWidth} bg-info`} />
        </div>
      </div>
    </div>
  );
}
