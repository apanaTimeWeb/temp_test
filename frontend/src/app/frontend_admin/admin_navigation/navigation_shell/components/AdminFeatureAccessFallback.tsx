// RESPONSIBILITY: Semantic-token fallback card shown when an Admin directly visits a LOCKED (paid add-on/tier) or HIDDEN (disabled) route.
'use client';

import { ArrowLeft, Lock, ShieldOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { ADMIN_NAVIGATION_SHELL_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/config/admin_navigation_shell.url_config';

interface AdminFeatureAccessFallbackProps {
  readonly mode: 'LOCKED' | 'HIDDEN';
  readonly planTier?: string | null;
  readonly reason?: string | null;
}

export function AdminFeatureAccessFallback({ mode, planTier, reason }: AdminFeatureAccessFallbackProps) {
  const t = useTranslations('ADMIN_SHELL');
  const isLocked = mode === 'LOCKED';
  const isSuspended = reason === 'SUBSCRIPTION_SUSPENDED';
  const isExpired = reason === 'SUBSCRIPTION_EXPIRED';
  const isBillingBlock = isSuspended || isExpired;

  const title = isSuspended
    ? t('SUBSCRIPTION_SUSPENDED_TITLE')
    : isExpired
      ? t('SUBSCRIPTION_EXPIRED_TITLE')
      : isLocked
        ? t('FEATURE_LOCKED_TITLE')
        : t('FEATURE_DISABLED_TITLE');
  const description = isSuspended
    ? t('SUBSCRIPTION_SUSPENDED_DESCRIPTION')
    : isExpired
      ? t('SUBSCRIPTION_EXPIRED_DESCRIPTION')
      : isLocked
        ? t('FEATURE_LOCKED_DESCRIPTION')
        : t('FEATURE_DISABLED_DESCRIPTION');

  return (
    <section
      role="status"
      aria-live="polite"
      data-testid={isLocked ? 'admin_navigation-feature-locked' : 'admin_navigation-feature-hidden'}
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
          {t('FEATURE_CURRENT_PLAN_LABEL')}: {planTier}
        </div>
      )}

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href={isBillingBlock ? `${ADMIN_NAVIGATION_SHELL_ROUTES.PROFILE}?view=subscription` : ADMIN_NAVIGATION_SHELL_ROUTES.DASHBOARD}
          data-testid="admin_navigation-feature-back-dashboard"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-text-primary motion-safe:transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
        >
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          <span>{isBillingBlock ? t('SUBSCRIPTION_VIEW_PLAN_CTA') : t('FEATURE_BACK_TO_DASHBOARD')}</span>
        </Link>

        {isLocked && (
          <Link
            href={`${ADMIN_NAVIGATION_SHELL_ROUTES.SUPPORT}?topic=upgrade`}
            data-testid="admin_navigation-feature-request-upgrade"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
          >
            <Lock size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('FEATURE_UPGRADE_CTA')}</span>
          </Link>
        )}
      </div>
    </section>
  );
}
