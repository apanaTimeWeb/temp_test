'use client';

import { Users, Package, Plus, Layers, CheckCircle2, IndianRupee, Calendar, RefreshCw } from 'lucide-react';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogFormatters';
import type { SuperadminSubscriptionPlan } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

interface SuperadminPlansPricingCatalogHeaderKpisProps {
  plans: SuperadminSubscriptionPlan[];
  selectedCycle: 'monthly' | 'half_yearly' | 'annual';
  onCycleChange: (cycle: 'monthly' | 'half_yearly' | 'annual') => void;
  onOpenAdd: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  locale: string;
  t: (key: string) => string;
}

export default function SuperadminPlansPricingCatalogHeaderKpis({
  plans,
  selectedCycle,
  onCycleChange,
  onOpenAdd,
  onRefresh,
  isRefreshing = false,
  locale,
  t,
}: SuperadminPlansPricingCatalogHeaderKpisProps) {
  const popularPlan = plans.find((p) => p.isPopular) ?? plans[1] ?? plans[0];
  const minPrice = plans.length > 0 ? Math.min(...plans.map((p) => p.price)) : 0;
  const maxMembers = plans.length > 0 ? Math.max(...plans.map((p) => p.members)) : 0;

  return (
    <div className="space-y-6">
      {/* Hero Header Card */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-primary-subtle text-primary-text shadow-xs">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                  {t('COPY.SAAS_SUBSCRIPTIONS')}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                  <span className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" />
                  SaaS Control Active
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                  {plans.length} Tier Configurations
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-text-secondary">
                Configure SaaS subscription tiers, branch entitlements, user quotas & features.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onRefresh && (
              <button
                type="button"
                disabled={isRefreshing}
                onClick={onRefresh}
                data-testid="superadmin_plans_pricing_catalog-refresh-btn"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover px-3.5 py-2.5 text-xs font-semibold text-text-primary motion-safe:transition-all cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
                <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            )}
            <button
              type="button"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-semibold text-on-primary shadow-card motion-safe:transition-all active:scale-95 cursor-pointer"
              onClick={onOpenAdd}
              data-testid="superadmin-subscriptions-subscriptions-overview-create-plan-2"
            >
              <Plus size={16} />
              <span>{t('COPY.CREATE_PLAN')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Vibrant KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Plans */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-info-text">Total Plans</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-info-bg text-info-text">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{plans.length}</div>
          <div className="mt-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-md bg-info-bg px-2 py-0.5 text-xs font-medium text-info-text border border-border">
              Active Tiers
            </span>
            <span className="text-xs text-text-secondary">Configured Plans</span>
          </div>
        </div>

        {/* Most Popular Plan */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-success-text">Top Tier</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{popularPlan?.name ?? 'Standard'}</div>
          <div className="mt-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-md bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text border border-border">
              {t('COPY.MOST_POPULAR')}
            </span>
            <span className="text-xs text-text-secondary">Recommended</span>
          </div>
        </div>

        {/* Entry Price */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary-text">Base Entry Price</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">
            {formatSuperadminSubscriptionsMajorPreviewCurrency(minPrice, 'INR', locale)}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-md bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-text border border-border">
              Per Month
            </span>
            <span className="text-xs text-text-secondary">Starter Tier</span>
          </div>
        </div>

        {/* Member Capacity */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-text">Max Member Scale</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-purple-bg text-purple-text">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{maxMembers.toLocaleString()}</div>
          <div className="mt-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-md bg-purple-bg px-2 py-0.5 text-xs font-medium text-purple-text border border-border">
              Enterprise Scale
            </span>
            <span className="text-xs text-text-secondary">Platform Limit</span>
          </div>
        </div>
      </div>

      {/* Billing Frequency Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-card">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
              <span>{t('COPY.BILLING_CYCLE')}</span>
            </h2>
            <p className="text-xs text-text-secondary">
              Switch cadence: Monthly, 6 Months (save 10%), or Annual (save ~17%)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center p-1 bg-surface rounded-xl border border-border self-start sm:self-auto gap-1">
          <button
            type="button"
            onClick={() => onCycleChange('monthly')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold motion-safe:transition-all cursor-pointer ${
              selectedCycle === 'monthly'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
            data-testid="superadmin-subscriptions-cycle-monthly"
          >
            {t('COPY.CYCLE_MONTHLY')}
          </button>
          <button
            type="button"
            onClick={() => onCycleChange('half_yearly')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold motion-safe:transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedCycle === 'half_yearly'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
            data-testid="superadmin-subscriptions-cycle-half-yearly"
          >
            <span>{t('COPY.CYCLE_HALF_YEARLY')}</span>
            <span className="text-xs font-extrabold px-1.5 py-0.5 rounded-full bg-success-bg text-success-text border border-border">
              Save 10%
            </span>
          </button>
          <button
            type="button"
            onClick={() => onCycleChange('annual')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold motion-safe:transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedCycle === 'annual'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
            data-testid="superadmin-subscriptions-cycle-annual"
          >
            <span>{t('COPY.CYCLE_ANNUALLY')}</span>
            <span className="text-xs font-extrabold px-1.5 py-0.5 rounded-full bg-warning-bg text-warning-text border border-border">
              Save ~17%
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
