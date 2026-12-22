// RESPONSIBILITY: Render localized top Hero Header card for SaaS Subscriptions Overview.
'use client';

import { useTranslations } from 'next-intl';
import { CreditCard, Plus, RefreshCw, ShieldCheck } from 'lucide-react';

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
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-primary-subtle text-primary-text">
            <CreditCard className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                {title}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success-border bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                <span className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
                {t('COPY.HEADER_STATUS_BADGE')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                <ShieldCheck size={12} className="text-primary-text" aria-hidden="true" />
                {t('COPY.HEADER_TENANTS_COUNT', { count: tenantsCount })}
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-text-secondary">
              {t('COPY.HEADER_SUBTITLE')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onRefresh && (
            <button
              type="button"
              disabled={isRefreshing}
              onClick={onRefresh}
              className="inline-flex min-h-11 min-w-28 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
              <span>{isRefreshing ? t('COPY.REFRESHING') : t('COPY.REFRESH')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onNewSubscription}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-semibold text-on-primary shadow-card motion-safe:transition-all motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <Plus size={16} aria-hidden="true" />
            <span>{t('COPY.NEW_SUBSCRIPTION')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
