// RESPONSIBILITY: Display hero header, catalog-wide live KPIs (filter-independent), refresh/create triggers, and dynamic billing cycle discounts.
// FLOW: PageClient -> SuperadminPlansPricingCatalogHeaderKpis -> onCycleChange / onOpenAdd / onRefresh.
'use client';

import { Calendar, CheckCircle2, IndianRupee, Layers, Package, Plus, RefreshCw, Users } from 'lucide-react';
import type { PricingCatalogSummary } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/schemas/SuperadminPlansPricingCatalogPlanSchema';
import type { SuperadminSubscriptionPlan } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';
import { displayValue } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogDisplayValue';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogFormatters';

type TranslateFn = (key: string, values?: Record<string, string | number>) => string;

interface SuperadminPlansPricingCatalogHeaderKpisProps {
  plans: SuperadminSubscriptionPlan[];
  totalPlans?: number;
  summary?: PricingCatalogSummary | null;
  selectedCycle: 'monthly' | 'half_yearly' | 'annual';
  onCycleChange: (cycle: 'monthly' | 'half_yearly' | 'annual') => void;
  onOpenAdd: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  locale: string;
  t: TranslateFn;
}

function formatTierLabel(raw: string | null | undefined): string {
  if (!raw) return '—';
  const upper = raw.toUpperCase();
  if (upper === 'STARTER') return 'Starter';
  if (upper === 'PROFESSIONAL') return 'Professional';
  if (upper === 'ENTERPRISE') return 'Enterprise';
  if (upper === 'CUSTOM') return 'Custom';
  return raw;
}

function formatDiscountChip(minPct: number | null | undefined, maxPct: number | null | undefined, t: TranslateFn): string | null {
  if (typeof minPct !== 'number' || typeof maxPct !== 'number' || maxPct <= 0) return null;
  if (minPct === maxPct) return t('COPY.PLANS_SAVE_EXACT', { pct: maxPct });
  return t('COPY.PLANS_SAVE_RANGE', { min: minPct, max: maxPct });
}

export default function SuperadminPlansPricingCatalogHeaderKpis({
  plans,
  totalPlans,
  summary,
  selectedCycle,
  onCycleChange,
  onOpenAdd,
  onRefresh,
  isRefreshing = false,
  locale,
  t,
}: SuperadminPlansPricingCatalogHeaderKpisProps) {
  const displayTotal = summary ? summary.totalPlans : (totalPlans ?? plans.length);
  const activeCount = summary ? summary.activePlans : plans.filter((p) => p.active !== false).length;
  const popularPlanName = summary ? summary.popularPlanName : (plans.find((p) => p.isPopular && p.active !== false)?.name ?? null);
  const minPrice = summary
    ? (summary.minMonthlyMinor !== null ? Math.round(Number(summary.minMonthlyMinor) / 100) : null)
    : (plans.length > 0 ? Math.min(...plans.map((p) => p.price)) : null);
  const maxMembers = summary
    ? summary.maxMemberLimit
    : (plans.length > 0 ? Math.max(...plans.map((p) => p.members)) : null);
  const maxMemberTierLabel = summary
    ? formatTierLabel(summary.maxMemberTierType)
    : (() => {
        const best = plans.reduce<SuperadminSubscriptionPlan | null>((acc, cur) => (!acc || cur.members > acc.members ? cur : acc), null);
        return formatTierLabel(best?.tierType ?? null);
      })();

  const halfChip = formatDiscountChip(summary?.halfYearlyDiscountMinPct, summary?.halfYearlyDiscountMaxPct, t);
  const yearChip = formatDiscountChip(summary?.yearlyDiscountMinPct, summary?.yearlyDiscountMaxPct, t);

  return (
    <div className="space-y-6">
      {/* Hero Header Card */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-primary-subtle text-primary-text shadow-xs">
              <Package className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                  {t('COPY.SAAS_SUBSCRIPTIONS')}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success-border bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" />
                  {t('COPY.PLANS_CONTROL_ACTIVE')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                  {t('COPY.PLANS_TIER_CONFIGS', { count: displayTotal })}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-text-secondary">{t('COPY.PLANS_HERO_SUBTITLE')}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onRefresh && (
              <button
                type="button"
                disabled={isRefreshing}
                onClick={onRefresh}
                data-testid="superadmin_plans_pricing_catalog-refresh-btn"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover px-3.5 py-2 text-xs font-semibold text-text-primary motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={14} aria-hidden="true" className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
                <span>{isRefreshing ? t('COPY.PLANS_REFRESHING') : t('COPY.PLANS_REFRESH')}</span>
              </button>
            )}
            <button
              type="button"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-semibold text-on-primary shadow-card motion-safe:transition-all motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              onClick={onOpenAdd}
              data-testid="superadmin-subscriptions-subscriptions-overview-create-plan-2"
            >
              <Plus size={16} aria-hidden="true" />
              <span>{t('COPY.CREATE_PLAN')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Catalog-Wide KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-info-text">{t('COPY.PLANS_KPI_TOTAL')}</span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-info-bg text-info-text">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{displayTotal}</div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-info-bg px-2 py-0.5 text-xs font-medium text-info-text border border-border">
              {t('COPY.PLANS_KPI_ACTIVE_COUNT', { count: activeCount })}
            </span>
            <span className="text-xs text-text-secondary">{t('COPY.PLANS_KPI_CONFIGURED')}</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-success-text">{t('COPY.PLANS_KPI_TOP_TIER')}</span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3 text-xl sm:text-2xl font-black text-text-primary break-words leading-tight">
            {displayValue(popularPlanName)}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium border border-border ${popularPlanName ? 'bg-success-bg text-success-text' : 'bg-surface text-text-secondary'}`}>
              {popularPlanName ? t('COPY.MOST_POPULAR') : t('COPY.PLANS_KPI_NONE_POPULAR')}
            </span>
            <span className="text-xs text-text-secondary">{t('COPY.PLANS_KPI_RECOMMENDED')}</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary-text">{t('COPY.PLANS_KPI_BASE_PRICE')}</span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
              <IndianRupee className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">
            {minPrice !== null ? formatSuperadminSubscriptionsMajorPreviewCurrency(minPrice, 'INR', locale) : displayValue(null)}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-text border border-border">
              {t('COPY.PLANS_KPI_PER_MONTH')}
            </span>
            <span className="text-xs text-text-secondary">{t('COPY.PLANS_KPI_ENTRY_TIER')}</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-text">{t('COPY.PLANS_KPI_MAX_MEMBERS')}</span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-purple-bg text-purple-text">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">
            {maxMembers !== null ? new Intl.NumberFormat(locale).format(maxMembers) : displayValue(null)}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-purple-bg px-2 py-0.5 text-xs font-medium text-purple-text border border-border">
              {maxMemberTierLabel}
            </span>
            <span className="text-xs text-text-secondary">{t('COPY.PLANS_KPI_PLATFORM_LIMIT')}</span>
          </div>
        </div>
      </div>

      {/* Billing Frequency Switcher (Dynamic Discounts Only) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-card">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
            <Calendar className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-text-primary">{t('COPY.BILLING_CYCLE')}</h2>
            <p className="text-xs text-text-secondary">{t('COPY.PLANS_CYCLE_SUBTITLE')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center p-1 bg-surface rounded-xl border border-border self-start sm:self-auto gap-1" role="group" aria-label={t('COPY.BILLING_CYCLE')}>
          <button
            type="button"
            aria-pressed={selectedCycle === 'monthly'}
            onClick={() => onCycleChange('monthly')}
            className={`min-h-11 px-3.5 py-1.5 rounded-lg text-xs font-bold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
              selectedCycle === 'monthly' ? 'bg-primary text-on-primary shadow-xs' : 'text-text-secondary hover:text-text-primary'
            }`}
            data-testid="superadmin-subscriptions-cycle-monthly"
          >
            {t('COPY.CYCLE_MONTHLY')}
          </button>
          <button
            type="button"
            aria-pressed={selectedCycle === 'half_yearly'}
            onClick={() => onCycleChange('half_yearly')}
            className={`min-h-11 px-3.5 py-1.5 rounded-lg text-xs font-bold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer flex items-center gap-1.5 ${
              selectedCycle === 'half_yearly' ? 'bg-primary text-on-primary shadow-xs' : 'text-text-secondary hover:text-text-primary'
            }`}
            data-testid="superadmin-subscriptions-cycle-half-yearly"
          >
            <span>{t('COPY.CYCLE_HALF_YEARLY')}</span>
            {halfChip && (
              <span className="text-xs font-extrabold px-1.5 py-0.5 rounded-full bg-success-bg text-success-text border border-border">
                {halfChip}
              </span>
            )}
          </button>
          <button
            type="button"
            aria-pressed={selectedCycle === 'annual'}
            onClick={() => onCycleChange('annual')}
            className={`min-h-11 px-3.5 py-1.5 rounded-lg text-xs font-bold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer flex items-center gap-1.5 ${
              selectedCycle === 'annual' ? 'bg-primary text-on-primary shadow-xs' : 'text-text-secondary hover:text-text-primary'
            }`}
            data-testid="superadmin-subscriptions-cycle-annual"
          >
            <span>{t('COPY.CYCLE_ANNUALLY')}</span>
            {yearChip && (
              <span className="text-xs font-extrabold px-1.5 py-0.5 rounded-full bg-warning-bg text-warning-text border border-border">
                {yearChip}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
