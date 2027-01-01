// RESPONSIBILITY: Render localized interactive KPI filter cards for SaaS Subscriptions Overview (Rule 70).
'use client';

import { useTranslations } from 'next-intl';
import { AlertTriangle, CheckCircle, Clock, ShieldCheck, TrendingUp } from 'lucide-react';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewFormatters';
import type { SubscriptionOverviewSummaryDto } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';

interface SuperadminSubscriptionsOverviewKpisProps {
  subscribers: SuperadminSubscriptionRecord[];
  summary?: SubscriptionOverviewSummaryDto;
  locale: string;
  activeStatusFilter?: string;
  onSelectStatusFilter?: (status: string) => void;
}

export default function SuperadminSubscriptionsOverviewKpis({
  subscribers,
  summary,
  locale,
  activeStatusFilter = 'all',
  onSelectStatusFilter,
}: SuperadminSubscriptionsOverviewKpisProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const totalCount = summary?.totalSubscriptions ?? subscribers.length;
  const mrrByCurrency = new Map<string, number>();
  for (const row of subscribers) {
    const cur = (row.currency || 'INR').toUpperCase();
    mrrByCurrency.set(cur, (mrrByCurrency.get(cur) ?? 0) + (typeof row.mrr === 'number' ? row.mrr : 0));
  }
  const totalMrrDisplay = summary?.totalMrr !== undefined
    ? formatSuperadminSubscriptionsMajorPreviewCurrency(summary.totalMrr, 'INR', locale)
    : mrrByCurrency.size === 0
      ? formatSuperadminSubscriptionsMajorPreviewCurrency(0, 'INR', locale)
      : Array.from(mrrByCurrency.entries())
          .map(([cur, amt]) => formatSuperadminSubscriptionsMajorPreviewCurrency(amt, cur, locale))
          .join(' + ');
  const activeCount = summary?.activeCount ?? subscribers.filter((r) => r.status === 'Active' || r.status === 'Paid').length;
  const graceCount =
    summary !== undefined
      ? summary.gracePeriodCount + summary.pastDueCount + summary.trialCount
      : subscribers.filter((r) => r.status === 'Grace Period' || r.status === 'Due Soon' || r.status === 'Past Due').length;
  const suspendedCount =
    summary !== undefined
      ? summary.suspendedCount + summary.cancelledOrExpiredCount
      : subscribers.filter((r) => r.status === 'Suspended' || r.status === 'Cancelled' || r.status === 'Expired').length;

  const activeRate = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0;

  const handleToggle = (targetStatus: string) => {
    if (!onSelectStatusFilter) return;
    onSelectStatusFilter(activeStatusFilter === targetStatus ? 'all' : targetStatus);
  };

  const cardBase =
    'relative overflow-hidden rounded-2xl border bg-card p-5 shadow-sm text-left w-full motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer';

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <button
        type="button"
        onClick={() => onSelectStatusFilter?.('all')}
        aria-pressed={activeStatusFilter === 'all'}
        className={`${cardBase} ${activeStatusFilter === 'all' ? 'border-primary ring-1 ring-focus-ring' : 'border-border hover:border-border-focus'}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-success-text">{t('COPY.KPI_TOTAL_MRR')}</span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">
          {totalMrrDisplay}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text border border-border">
            {t('COPY.KPI_ACTIVE_BILLING')}
          </span>
          <span className="text-xs text-text-secondary">{t('COPY.KPI_SHOW_ALL')}</span>
        </div>
      </button>

      <button
        type="button"
        onClick={() => handleToggle('Active')}
        aria-pressed={activeStatusFilter === 'Active'}
        className={`${cardBase} ${activeStatusFilter === 'Active' ? 'border-primary ring-1 ring-focus-ring' : 'border-border hover:border-border-focus'}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-text">{t('COPY.KPI_ACTIVE_TENANTS')}</span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
            <CheckCircle className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{activeCount}</div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-text border border-border">
            {t('COPY.KPI_GOOD_STANDING', { percent: activeRate })}
          </span>
          <span className="text-xs text-text-secondary">{t('COPY.KPI_OPERATIONAL')}</span>
        </div>
      </button>

      <button
        type="button"
        onClick={() => handleToggle('grace_due')}
        aria-pressed={activeStatusFilter === 'grace_due'}
        className={`${cardBase} ${activeStatusFilter === 'grace_due' ? 'border-primary ring-1 ring-focus-ring' : 'border-border hover:border-border-focus'}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-warning-text">{t('COPY.KPI_GRACE_DUE')}</span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-warning-bg text-warning-text">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{graceCount}</div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-warning-bg px-2 py-0.5 text-xs font-medium text-warning-text border border-border">
            {t('COPY.KPI_SAFETY_BUFFER')}
          </span>
          <span className="text-xs text-text-secondary">{t('COPY.KPI_NO_DATA_LOSS')}</span>
        </div>
      </button>

      <button
        type="button"
        onClick={() => handleToggle('restricted')}
        aria-pressed={activeStatusFilter === 'restricted'}
        className={`${cardBase} ${activeStatusFilter === 'restricted' ? 'border-primary ring-1 ring-focus-ring' : 'border-border hover:border-border-focus'}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-danger-text">{t('COPY.KPI_RESTRICTED')}</span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-danger-bg text-danger-text">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{suspendedCount}</div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger-text border border-border">
            <ShieldCheck size={12} className="text-success-text inline" aria-hidden="true" /> {t('COPY.KPI_READ_ONLY')}
          </span>
          <span className="text-xs text-text-secondary">{t('COPY.KPI_EXPORT_ALLOWED')}</span>
        </div>
      </button>
    </div>
  );
}
