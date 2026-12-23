/** Responsibility: Interactive billing KPI cards computed from live invoice records (Rule 70 filterable cards) with EN/HI i18n. */
'use client';

import { useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AlertCircle, CheckCircle, CreditCard, TrendingUp } from 'lucide-react';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesFormatters';
import type {
  SuperadminBillingInvoiceSample,
  SuperadminBillingInvoicesSummary,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';

interface SuperadminBillingInvoicesKpiCardsProps {
  invoices?: SuperadminBillingInvoiceSample[];
  summary?: SuperadminBillingInvoicesSummary;
  activeStatusFilter?: string;
  onFilterStatus?: (status: string) => void;
}

export default function SuperadminBillingInvoicesKpiCards({
  invoices = [],
  summary,
  activeStatusFilter = 'all',
  onFilterStatus,
}: SuperadminBillingInvoicesKpiCardsProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const currencyCode = 'INR';

  const metrics = useMemo(() => {
    const clampPct = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
    if (summary) {
      const totalCount = summary.totalInvoices;
      const paid = summary.paidCount;
      const overdueCnt = summary.overdueCount + summary.failedCount;
      const pendingCnt = summary.pendingCount;
      const rate = totalCount > 0 ? Math.round((paid / totalCount) * 1000) / 10 : 0;
      return {
        collected: Math.round(summary.totalCollectedAmount * 100),
        overdue: Math.round(summary.overdueAmount * 100),
        pending: Math.round(summary.pendingAmount * 100),
        paid, totalCount, rate, overdueCnt, pendingCnt,
        paidPct: clampPct(rate),
        overduePct: totalCount > 0 ? clampPct((overdueCnt / totalCount) * 100) : 0,
        pendingPct: totalCount > 0 ? clampPct((pendingCnt / totalCount) * 100) : 0,
      };
    }
    let collected = 0; let overdue = 0; let pending = 0;
    let paid = 0; let overdueCnt = 0; let pendingCnt = 0;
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
    return {
      collected, overdue, pending, paid, totalCount, rate, overdueCnt, pendingCnt,
      paidPct: clampPct(rate),
      overduePct: totalCount > 0 ? clampPct((overdueCnt / totalCount) * 100) : 0,
      pendingPct: totalCount > 0 ? clampPct((pendingCnt / totalCount) * 100) : 0,
    };
  }, [invoices, summary]);

  const toggleFilter = (target: string) => {
    if (!onFilterStatus) return;
    onFilterStatus(activeStatusFilter.toLowerCase() === target.toLowerCase() ? 'all' : target);
  };

  const cards = [
    {
      key: 'Paid', title: tCopy('INVOICES.KPI_COLLECTED'), titleClass: 'text-success-text', iconWrapClass: 'bg-success-bg text-success-text', Icon: TrendingUp,
      value: FormatCurrency(metrics.collected, currencyCode, locale), valueClass: 'text-text-primary',
      pillClass: 'text-success-text bg-success-bg', PillIcon: CheckCircle, pillLabel: tCopy('INVOICES.KPI_VERIFIED'),
      meta: tCopy('INVOICES.KPI_RATE_TEXT', { rate: metrics.rate, paid: metrics.paid, total: metrics.totalCount }),
      metaClass: 'text-text-secondary', pct: metrics.paidPct, accentClass: 'accent-success',
    },
    {
      key: 'Overdue', title: tCopy('INVOICES.KPI_OVERDUE'), titleClass: 'text-danger-text', iconWrapClass: 'bg-danger-bg text-danger-text', Icon: AlertCircle,
      value: FormatCurrency(metrics.overdue, currencyCode, locale), valueClass: 'text-danger-text',
      pillClass: 'text-danger-text bg-danger-bg', PillIcon: AlertCircle, pillLabel: tCopy('INVOICES.KPI_DUNNING'),
      meta: tCopy('INVOICES.KPI_COUNT_OVERDUE', { count: metrics.overdueCnt }),
      metaClass: 'text-warning-text', pct: metrics.overduePct, accentClass: 'accent-danger',
    },
    {
      key: 'Pending', title: tCopy('INVOICES.KPI_PENDING'), titleClass: 'text-info-text', iconWrapClass: 'bg-info-bg text-info-text', Icon: CreditCard,
      value: FormatCurrency(metrics.pending, currencyCode, locale), valueClass: 'text-info-text',
      pillClass: 'text-info-text bg-info-bg', PillIcon: CreditCard, pillLabel: tCopy('INVOICES.KPI_AWAITING'),
      meta: tCopy('INVOICES.KPI_COUNT_PENDING', { count: metrics.pendingCnt }),
      metaClass: 'text-text-secondary', pct: metrics.pendingPct, accentClass: 'accent-info',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mb-6">
      {cards.map((card) => {
        const isActive = activeStatusFilter.toLowerCase() === card.key.toLowerCase();
        const CardIcon = card.Icon;
        const PillIcon = card.PillIcon;
        return (
          <button
            key={card.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => toggleFilter(card.key)}
            className={`text-left relative overflow-hidden rounded-2xl border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-focus-ring ${isActive ? 'border-border-focus ring-2 ring-focus-ring' : 'border-border'}`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-bold uppercase tracking-wider ${card.titleClass}`}>{card.title}</span>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl border border-border ${card.iconWrapClass}`}>
                <CardIcon size={18} aria-hidden="true" />
              </div>
            </div>
            <div className={`text-2xl sm:text-3xl font-black tracking-tight font-mono ${card.valueClass}`}>{card.value}</div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className={`inline-flex items-center gap-1.5 font-semibold px-2.5 py-0.5 rounded-full border border-border ${card.pillClass}`}>
                <PillIcon size={12} aria-hidden="true" /> {card.pillLabel}
              </span>
              <span className={`text-xs font-medium ${card.metaClass}`}>{card.meta}</span>
            </div>
            <progress max={100} value={card.pct} aria-label={card.title} className={`mt-3 block h-1.5 w-full overflow-hidden rounded-full ${card.accentClass}`} />
          </button>
        );
      })}
    </div>
  );
}
