// RESPONSIBILITY: Render high-visibility policy notice guaranteeing zero silent extra billing and highlighting cap blocks.
'use client';

import React from 'react';
import { AlertTriangle, ShieldCheck, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { SUPERADMIN_USAGE_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/config/superadmin_usage_overview.url_config';

interface SuperadminUsageOverviewOverageBannerProps {
  exceededCount: number;
  pendingRequestsCount: number;
}

export function SuperadminUsageOverviewOverageBanner({
  exceededCount,
  pendingRequestsCount,
}: SuperadminUsageOverviewOverageBannerProps) {
  const t = useTranslations('SUPERADMIN_USAGE_OVERVIEW');
  return (
    <div className="space-y-3">
      {/* ── Policy Guarantee Strip ── */}
      <div className="rounded-2xl border border-success-border bg-success-bg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-success-text shadow-card">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-card text-success-text border border-success-border shadow-xs">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <span className="font-bold text-success-text">{t('banner_guarantee_title')}</span>{' '}
            {t('banner_guarantee_desc')}
          </div>
        </div>
      </div>

      {/* ── Exceeded Cap Warning ── */}
      {exceededCount > 0 && (
        <div className="rounded-2xl border border-warning-border bg-warning-bg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card">
          <div className="flex items-start gap-3">
            <span className="p-2.5 rounded-xl bg-card text-warning-text border border-warning-border shrink-0 mt-0.5 shadow-xs">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <div className="text-xs font-bold text-warning-text flex items-center gap-2 flex-wrap">
                {t('banner_exceeded_title')}
                <span className="px-2 py-0.5 rounded-full text-xs bg-danger-bg text-danger-text font-semibold border border-danger-border">
                  {t('banner_exceeded_badge')}
                </span>
              </div>
              <p className="text-xs text-text-secondary leading-relaxed">
                {t('banner_exceeded_desc', { count: exceededCount })}
                {pendingRequestsCount > 0 ? t('banner_pending_suffix', { pending: pendingRequestsCount }) : ''}
              </p>
            </div>
          </div>
          {pendingRequestsCount > 0 && (
            <Link
              href={SUPERADMIN_USAGE_OVERVIEW_ROUTES.quotaRequests}
              className="inline-flex items-center gap-1.5 shrink-0 rounded-xl px-4 py-2 text-xs font-bold bg-card border border-warning-border hover:bg-surface-hover text-warning-text motion-safe:transition-all shadow-card motion-safe:active:scale-95 cursor-pointer"
            >
              {t('banner_review_cta', { pending: pendingRequestsCount })} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}