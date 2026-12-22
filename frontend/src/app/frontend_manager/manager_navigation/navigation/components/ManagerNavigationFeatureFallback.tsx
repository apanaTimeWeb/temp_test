// RESPONSIBILITY: Semantic-token fallback card shown when a Manager directly visits a LOCKED (paid add-on/tier) or HIDDEN (disabled) route.
'use client';

import { ArrowLeft, Lock, ShieldOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { MANAGER_NAVIGATION_NAVIGATION_ROUTES } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';

interface ManagerNavigationFeatureFallbackProps {
  readonly mode: 'LOCKED' | 'HIDDEN';
  readonly planTier?: string | null;
  readonly reason?: string | null;
}

export function ManagerNavigationFeatureFallback({ mode, planTier, reason }: ManagerNavigationFeatureFallbackProps) {
  const t = useTranslations('manager.manager_navigation.ui');
  const isLocked = mode === 'LOCKED';
  const isSuspended = reason === 'SUBSCRIPTION_SUSPENDED';
  const isExpired = reason === 'SUBSCRIPTION_EXPIRED';
  const isBillingBlock = isSuspended || isExpired;

  const title = isSuspended
    ? t('subscription_suspended_title')
    : isExpired
      ? t('subscription_expired_title')
      : isLocked
        ? t('feature_locked_title')
        : t('feature_disabled_title');
  const description = isSuspended
    ? t('subscription_suspended_description')
    : isExpired
      ? t('subscription_expired_description')
      : isLocked
        ? t('feature_locked_description')
        : t('feature_disabled_description');

  return (
    <section
      role="status"
      aria-live="polite"
      data-testid={isLocked ? 'manager_navigation-feature-locked' : 'manager_navigation-feature-hidden'}
      className="mx-auto my-12 max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-card"
    >
      <div
        className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border ${
          isBillingBlock || !isLocked ? 'bg-danger-bg text-danger-text' : 'bg-warning-bg text-warning-text'
        }`}
      >
        {isLocked ? (
          <Lock size={18} strokeWidth={2} aria-hidden="true" />
        ) : (
          <ShieldOff size={18} strokeWidth={2} aria-hidden="true" />
        )}
      </div>

      <h1 className="text-lg font-bold text-text-primary">{title}</h1>

      <p className="mt-2 text-sm leading-relaxed text-text-secondary">{description}</p>

      {isLocked && planTier && (
        <div className="mt-3 inline-flex items-center rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-text-secondary">
          {t('feature_current_plan_label')}: {planTier}
        </div>
      )}

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {!isBillingBlock && (
          <Link
            href={MANAGER_NAVIGATION_NAVIGATION_ROUTES.DASHBOARD}
            data-testid="manager_navigation-feature-back-dashboard"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-text-primary motion-safe:transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
          >
            <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('feature_back_to_dashboard')}</span>
          </Link>
        )}

        {isLocked && (
          <Link
            href={MANAGER_NAVIGATION_NAVIGATION_ROUTES.HELP_SUPPORT}
            data-testid="manager_navigation-feature-request-upgrade"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
          >
            <Lock size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('feature_upgrade_cta')}</span>
          </Link>
        )}
      </div>
    </section>
  );
}
