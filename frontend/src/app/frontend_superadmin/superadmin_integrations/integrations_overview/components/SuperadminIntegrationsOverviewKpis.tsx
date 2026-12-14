'use client';

import React from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import type { IntegrationSummaryStats } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

interface SuperadminIntegrationsOverviewKpisProps {
  summary: IntegrationSummaryStats | null | undefined;
}

export function SuperadminIntegrationsOverviewKpis({ summary }: SuperadminIntegrationsOverviewKpisProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
      <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-card">
        <span className="text-xs font-medium text-text-secondary block">Total Providers</span>
        <div className="text-xl font-bold text-text-primary">{summary?.totalGateways ?? 0}</div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-card">
        <span className="text-xs font-medium text-text-secondary block">Active Live</span>
        <div className="text-xl font-bold text-success-text flex items-center gap-1.5">
          <CheckCircle2 size={16} /> {summary?.activeGateways ?? 0}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-card">
        <span className="text-xs font-medium text-text-secondary block">Failed Retries Queue</span>
        <div className="text-xl font-bold text-warning-text flex items-center gap-1.5">
          <RefreshCw size={16} /> {summary?.failedWebhooksCount ?? 0}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-card">
        <span className="text-xs font-medium text-text-secondary block">Active API Keys</span>
        <div className="text-xl font-bold text-purple-text">{summary?.activeApiKeysCount ?? 0}</div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-1 shadow-card col-span-2 sm:col-span-1">
        <span className="text-xs font-medium text-text-secondary block">API Calls Today</span>
        <div className="text-xl font-bold text-info-text">
          {(summary?.todayApiRequestsCount ?? 0).toLocaleString()}
        </div>
      </div>
    </div>
  );
}
