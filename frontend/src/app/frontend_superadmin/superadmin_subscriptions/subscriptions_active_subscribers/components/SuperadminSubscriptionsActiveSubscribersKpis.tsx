// RESPONSIBILITY: Display real backend KPI summary metrics as interactive status filter cards (Rule 70, no fake widths).
// FLOW: PageClient -> SuperadminSubscriptionsActiveSubscribersKpis -> onSelectStatus callback -> URL-synced filter.
'use client';

import { AlertCircle, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersFormatters';
import type { ActiveSubscribersSummaryDto } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/schemas/SuperadminSubscriptionsActiveSubscribersSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';

export interface SuperadminSubscriptionsActiveSubscribersKpisProps {
  subs: readonly SuperadminSubscriptionRecord[];
  summary?: ActiveSubscribersSummaryDto;
  locale: string;
  activeStatusFilter?: string;
  onSelectStatus?: (status: 'all' | 'Paid' | 'Due Soon' | 'Overdue') => void;
}

export function SuperadminSubscriptionsActiveSubscribersKpis({
  subs,
  summary,
  locale,
  activeStatusFilter = 'all',
  onSelectStatus,
}: SuperadminSubscriptionsActiveSubscribersKpisProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const totalCount = summary?.totalSubscribers ?? subs.length;
  const totalMrr =
    summary?.totalMrr ?? subs.reduce((acc, row) => acc + (typeof row.mrr === 'number' ? row.mrr : 0), 0);
  const paidCount = summary?.paidCount ?? subs.filter((row) => row.status === 'Paid').length;
  const dueCount = summary?.dueSoonCount ?? subs.filter((row) => row.status === 'Due Soon').length;
  const overdueCount = summary?.overdueCount ?? subs.filter((row) => row.status === 'Overdue').length;
  const paidPercent = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;
  const duePercent = totalCount > 0 ? Math.round((dueCount / totalCount) * 100) : 0;
  const overduePercent = totalCount > 0 ? Math.round((overdueCount / totalCount) * 100) : 0;

  const handleToggle = (status: 'all' | 'Paid' | 'Due Soon' | 'Overdue') => {
    if (!onSelectStatus) return;
    onSelectStatus(activeStatusFilter === status ? 'all' : status);
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* KPI 1 — All Subscribers / Total MRR */}
      <button
        type="button"
        onClick={() => handleToggle('all')}
        aria-pressed={activeStatusFilter === 'all'}
        className={`relative overflow-hidden rounded-2xl border p-5 text-left shadow-card bg-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
          activeStatusFilter === 'all' ? 'border-success-border' : 'border-border hover:border-border-focus'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-success-text">
            {t('COPY.KPI_PIPELINE_MRR')}
          </span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-success-border bg-success-bg text-success-text">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">
          {formatSuperadminSubscriptionsMajorPreviewCurrency(totalMrr, 'INR', locale)}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text border border-success-border">
            {t('COPY.KPI_RECURRING_ACTIVE')}
          </span>
          <span className="text-xs text-text-secondary">
            {t('COPY.KPI_TOTAL_RECORDS_COUNT', { count: totalCount })}
          </span>
        </div>
      </button>

      {/* KPI 2 — Paid */}
      <button
        type="button"
        onClick={() => handleToggle('Paid')}
        aria-pressed={activeStatusFilter === 'Paid'}
        className={`relative overflow-hidden rounded-2xl border p-5 text-left shadow-card bg-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
          activeStatusFilter === 'Paid' ? 'border-primary-border' : 'border-border hover:border-border-focus'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-text">
            {t('COPY.KPI_PAID_SUBSCRIBERS')}
          </span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
            <CheckCircle className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{paidCount}</div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-text border border-border">
            {t('COPY.KPI_PERCENT_CURRENT', { percent: paidPercent })}
          </span>
          <span className="text-xs text-text-secondary">{t('COPY.KPI_CLICK_TO_FILTER')}</span>
        </div>
      </button>

      {/* KPI 3 — Due Soon */}
      <button
        type="button"
        onClick={() => handleToggle('Due Soon')}
        aria-pressed={activeStatusFilter === 'Due Soon'}
        className={`relative overflow-hidden rounded-2xl border p-5 text-left shadow-card bg-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
          activeStatusFilter === 'Due Soon' ? 'border-warning-border' : 'border-border hover:border-border-focus'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-warning-text">
            {t('COPY.KPI_DUE_SOON')}
          </span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-warning-border bg-warning-bg text-warning-text">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{dueCount}</div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-warning-bg px-2 py-0.5 text-xs font-medium text-warning-text border border-warning-border">
            {t('COPY.KPI_PERCENT_OF_TOTAL', { percent: duePercent })}
          </span>
          <span className="text-xs text-text-secondary">{t('COPY.KPI_PAYMENT_PENDING')}</span>
        </div>
      </button>

      {/* KPI 4 — Overdue */}
      <button
        type="button"
        onClick={() => handleToggle('Overdue')}
        aria-pressed={activeStatusFilter === 'Overdue'}
        className={`relative overflow-hidden rounded-2xl border p-5 text-left shadow-card bg-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
          activeStatusFilter === 'Overdue' ? 'border-danger-border' : 'border-border hover:border-border-focus'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-danger-text">
            {t('COPY.KPI_OVERDUE')}
          </span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-danger-border bg-danger-bg text-danger-text">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{overdueCount}</div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger-text border border-danger-border">
            {t('COPY.KPI_PERCENT_OF_TOTAL', { percent: overduePercent })}
          </span>
          <span className="text-xs text-text-secondary">{t('COPY.KPI_ACTION_REQUIRED')}</span>
        </div>
      </button>
    </div>
  );
}
export default SuperadminSubscriptionsActiveSubscribersKpis;
