// components/SuperadminUsageQuotaRequestsKpiCards.tsx
// RESPONSIBILITY: Display aggregate KPI telemetry cards for quota expansion requests.
'use client';

import React from 'react';
import { GitBranch, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { QuotaRequestsKpis } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';

interface SuperadminUsageQuotaRequestsKpiCardsProps {
  kpis?: QuotaRequestsKpis;
}

export function SuperadminUsageQuotaRequestsKpiCards({
  kpis,
}: SuperadminUsageQuotaRequestsKpiCardsProps) {
  const t = useTranslations('SUPERADMIN_USAGE_QUOTA_REQUESTS');
  if (!kpis) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: t('kpi_pending_title'),
      value: kpis.pendingReviewCount,
      sub: t('kpi_pending_sub', { count: kpis.branchExpansionRequestsCount }),
      icon: Clock,
      color: 'text-warning-text',
      border: 'border-warning-border',
      bg: 'bg-card',
      badge: t('kpi_pending_badge'),
      badgeClass: 'bg-warning-bg text-warning-text border-warning-border',
      iconTile: 'bg-warning-bg border-warning-border text-warning-text',
    },
    {
      title: t('kpi_branch_title'),
      value: kpis.branchExpansionRequestsCount,
      sub: t('kpi_branch_sub'),
      icon: GitBranch,
      color: 'text-primary-text',
      border: 'border-primary-border',
      bg: 'bg-card',
      badge: t('kpi_branch_badge'),
      badgeClass: 'bg-primary-subtle text-primary-text border-primary-border',
      iconTile: 'bg-primary-subtle border-primary-border text-primary-text',
    },
    {
      title: t('kpi_approved_title'),
      value: kpis.approvedCount,
      sub: t('kpi_approved_sub'),
      icon: CheckCircle2,
      color: 'text-success-text',
      border: 'border-success-border',
      bg: 'bg-card',
      badge: t('kpi_approved_badge'),
      badgeClass: 'bg-success-bg text-success-text border-success-border',
      iconTile: 'bg-success-bg border-success-border text-success-text',
    },
    {
      title: t('kpi_rejected_title'),
      value: kpis.rejectedCount,
      sub: t('kpi_rejected_sub'),
      icon: XCircle,
      color: 'text-danger-text',
      border: 'border-danger-border',
      bg: 'bg-card',
      badge: t('kpi_rejected_badge'),
      badgeClass: 'bg-danger-bg text-danger-text border-danger-border',
      iconTile: 'bg-danger-bg border-danger-border text-danger-text',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.title}
            className={`p-4 rounded-2xl border ${c.border} ${c.bg} shadow-card flex flex-col justify-between space-y-2 hover:scale-[1.01] motion-safe:transition-all`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text-primary flex items-center gap-2">
                <span className={`p-1.5 rounded-lg border ${c.iconTile}`}>
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {c.title}
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border shadow-xs ${c.badgeClass}`}>
                {c.badge}
              </span>
            </div>
            <div className="text-2xl font-black text-text-primary tracking-tight tabular-nums">{c.value}</div>
            <div className="text-xs text-text-secondary">{c.sub}</div>
          </div>
        );
      })}
    </div>
  );
}