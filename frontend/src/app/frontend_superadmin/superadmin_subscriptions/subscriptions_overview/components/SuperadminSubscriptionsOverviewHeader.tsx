'use client';
// RESPONSIBILITY: Render top Hero Header card for SaaS Subscriptions Overview (< 100 lines).
import { CreditCard, ShieldCheck, Plus, RefreshCw } from 'lucide-react';

interface SuperadminSubscriptionsOverviewHeaderProps {
  title: string;
  tenantsCount: number;
  onNewSubscription: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function SuperadminSubscriptionsOverviewHeader({
  title,
  tenantsCount,
  onNewSubscription,
  onRefresh,
  isRefreshing = false,
}: SuperadminSubscriptionsOverviewHeaderProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card backdrop-blur-md">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-primary-subtle text-primary-text shadow-inner">
            <CreditCard className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                {title}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                <span className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" />
                SaaS Lifecycle Active
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                <ShieldCheck size={12} className="text-primary-text" />
                {tenantsCount} Tenants
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-text-secondary">
              SaaS tenant subscription lifecycle, tier upgrades, renewals, grace period & audit history.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              disabled={isRefreshing}
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onNewSubscription}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-semibold text-on-primary shadow-card motion-safe:transition-all active:scale-95 cursor-pointer"
          >
            <Plus size={16} />
            <span>New Subscription</span>
          </button>
        </div>
      </div>
    </div>
  );
}
