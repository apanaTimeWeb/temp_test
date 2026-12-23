// RESPONSIBILITY: Display catalog-wide promotion KPI metrics from backend summary (filter-independent) with interactive status filters.
// FLOW: PageClient -> SuperadminPlansPromotionsKpiGrid -> optional onSelectStatus filter callback.
'use client';

import { Clock, Percent, Tag, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { PromotionsStatusFilter } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsUrlState';

interface KpiGridProps {
  activeCount: number;
  inactiveCount: number;
  totalUses: number;
  totalMaxUses: number;
  expiredCount: number;
  activeStatusFilter?: PromotionsStatusFilter;
  onSelectStatus?: (status: PromotionsStatusFilter) => void;
}

export default function SuperadminPlansPromotionsKpiGrid({
  activeCount,
  inactiveCount,
  totalUses,
  totalMaxUses,
  expiredCount,
  activeStatusFilter = 'ALL',
  onSelectStatus,
}: KpiGridProps) {
  const t = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const numFmt = new Intl.NumberFormat(locale);
  const utilizationPercent = totalMaxUses > 0 ? Math.min(100, Math.round((totalUses / totalMaxUses) * 100)) : 0;

  const toggleStatus = (target: PromotionsStatusFilter) => {
    if (!onSelectStatus) return;
    onSelectStatus(activeStatusFilter === target ? 'ALL' : target);
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <button
        type="button"
        onClick={() => toggleStatus('Active')}
        aria-pressed={activeStatusFilter === 'Active'}
        className={`relative overflow-hidden rounded-2xl border bg-card p-5 text-left shadow-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
          activeStatusFilter === 'Active' ? 'border-success-border' : 'border-border hover:border-border-focus'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-success-text">{t('COPY.PROMO_KPI_ACTIVE')}</span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
            <Tag className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{numFmt.format(activeCount)}</div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text border border-border">
            {t('COPY.PROMO_KPI_LIVE_DISCOUNTS')}
          </span>
          <span className="text-xs text-text-secondary">{t('COPY.PROMO_KPI_CLICK_FILTER')}</span>
        </div>
      </button>

      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-text">{t('COPY.PROMO_KPI_REDEMPTIONS')}</span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{numFmt.format(totalUses)}</div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-text border border-border">
            {t('COPY.PROMO_KPI_UTILIZATION', { percent: utilizationPercent })}
          </span>
          <span className="text-xs text-text-secondary">{t('COPY.PROMO_KPI_ALL_CAMPAIGNS')}</span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-info-text">{t('COPY.PROMO_KPI_CAPACITY')}</span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-info-bg text-info-text">
            <Percent className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{numFmt.format(totalMaxUses)}</div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-info-bg px-2 py-0.5 text-xs font-medium text-info-text border border-border">
            {t('COPY.PROMO_KPI_MAX_LIMIT')}
          </span>
          <span className="text-xs text-text-secondary">{t('COPY.PROMO_KPI_OVERALL_QUOTA')}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => toggleStatus('Expired')}
        aria-pressed={activeStatusFilter === 'Expired'}
        className={`relative overflow-hidden rounded-2xl border bg-card p-5 text-left shadow-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
          activeStatusFilter === 'Expired' ? 'border-danger-border' : 'border-border hover:border-border-focus'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-danger-text">{t('COPY.PROMO_KPI_EXPIRED')}</span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-danger-bg text-danger-text">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{numFmt.format(expiredCount)}</div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger-text border border-border">
            {t('COPY.PROMO_KPI_PAST_VALIDITY')}
          </span>
          <span className="text-xs text-text-secondary">
            {t('COPY.PROMO_KPI_INACTIVE_COUNT', { count: numFmt.format(inactiveCount) })}
          </span>
        </div>
      </button>
    </div>
  );
}
