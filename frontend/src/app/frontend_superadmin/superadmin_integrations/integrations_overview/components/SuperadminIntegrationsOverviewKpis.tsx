'use client';

import React from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { IntegrationSummaryStats } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

interface SuperadminIntegrationsOverviewKpisProps {
  summary: IntegrationSummaryStats | null | undefined;
}

export function SuperadminIntegrationsOverviewKpis({ summary }: SuperadminIntegrationsOverviewKpisProps) {
  const t = useTranslations('SUPERADMIN_INTEGRATIONS');
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
      <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-card">
        <span className="text-xs font-medium text-text-secondary block">{t('STATS.TOTAL_PROVIDERS')}</span>
        <div className="text-xl font-bold text-text-primary tabular-nums">{summary?.totalGateways ?? 0}</div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-card">
        <span className="text-xs font-medium text-text-secondary block">{t('STATS.ACTIVE_CONNECTIONS')}</span>
        <div className="text-xl font-bold text-success-text flex items-center gap-1.5 tabular-nums">
          <CheckCircle2 size={16} aria-hidden="true" /> {summary?.activeGateways ?? 0}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-card">
        <span className="text-xs font-medium text-text-secondary block">{t('COPY.KPI_FAILED_RETRIES')}</span>
        <div className="text-xl font-bold text-warning-text flex items-center gap-1.5 tabular-nums">
          <RefreshCw size={16} aria-hidden="true" /> {summary?.failedWebhooksCount ?? 0}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-card">
        <span className="text-xs font-medium text-text-secondary block">{t('STATS.ACTIVE_KEYS')}</span>
        <div className="text-xl font-bold text-purple-text tabular-nums">{summary?.activeApiKeysCount ?? 0}</div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-card col-span-2 sm:col-span-1">
        <span className="text-xs font-medium text-text-secondary block">{t('COPY.KPI_API_CALLS_TODAY')}</span>
        <div className="text-xl font-bold text-info-text tabular-nums">
          {(summary?.todayApiRequestsCount ?? 0).toLocaleString()}
        </div>
      </div>
    </div>
  );
}
