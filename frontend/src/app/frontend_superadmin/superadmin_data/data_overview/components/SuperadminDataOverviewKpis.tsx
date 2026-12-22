// components/SuperadminDataOverviewKpis.tsx
// RESPONSIBILITY: Renders KPI cards for Superadmin Data Overview (Platform DR Score, Snapshots, Storage, Replication). No API calls.
'use client';

import React from 'react';
import { Database, HardDrive, ShieldCheck, RefreshCw, Layers, CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminDataOverviewMetrics } from '@/app/frontend_superadmin/superadmin_data/data_overview/types/superadmin_data_overview.types';
import {
  formatGigabytes,
  formatTimestamp,
  getStatusBadgeVariant,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/superadmin_data_overview_formatters';
import { displayValue } from '@/lib/display_value';

interface SuperadminDataOverviewKpisProps {
  metrics: SuperadminDataOverviewMetrics | undefined;
}

export function SuperadminDataOverviewKpis({ metrics }: SuperadminDataOverviewKpisProps) {
  const t = useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY');
  if (!metrics) return null;

  const storagePercentage =
    metrics.storageQuotaGb > 0
      ? Math.min(100, Math.max(0, Math.round((metrics.totalStorageUsedGb / metrics.storageQuotaGb) * 100)))
      : 0;

  const replicationBadge = getStatusBadgeVariant(metrics.replicationHealth);
  const tenantBadge = getStatusBadgeVariant(metrics.tenantIsolationIntegrity);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5" data-testid="data_overview-kpis-grid">
      {/* 1. DR Readiness Score */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-success-text uppercase tracking-wider">
              {t('KPI_READINESS')}
            </span>
            <span className="p-2.5 rounded-xl bg-success-bg border border-border text-success-text">
              <ShieldCheck size={20} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="text-3xl sm:text-4xl font-extrabold text-text-primary tracking-tight tabular-nums">
              {displayValue(metrics.platformDrScore)}%
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-success-bg border border-border text-success-text font-bold">
              {t('KPI_HA_BADGE')}
            </span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse inline-block" aria-hidden="true" />
            {replicationBadge.label}
          </span>
          <span className="text-success-text font-bold">{t('KPI_ZERO_BLEED')}</span>
        </div>
      </div>

      {/* 2. Active Snapshots */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-info-text uppercase tracking-wider">
              {t('KPI_SNAPSHOTS')}
            </span>
            <span className="p-2.5 rounded-xl bg-info-bg border border-border text-info-text">
              <Database size={20} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="text-3xl sm:text-4xl font-extrabold text-text-primary tracking-tight tabular-nums">
              {displayValue(metrics.totalSnapshotsCount)}
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-info-bg border border-border text-info-text font-bold">
              {t('KPI_POLICIES', { count: metrics.activeSchedulesCount })}
            </span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-2 text-xs text-text-secondary">
          <span className="truncate max-w-[190px]" title={metrics.lastBackupTimestamp ?? undefined}>
            {t('KPI_LAST', { time: formatTimestamp(metrics.lastBackupTimestamp) })}
          </span>
          <span className="text-info-text font-semibold shrink-0">{t('KPI_ATOMIC')}</span>
        </div>
      </div>

      {/* 3. Storage Consumption */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-warning-text uppercase tracking-wider">
              {t('KPI_STORAGE')}
            </span>
            <span className="p-2.5 rounded-xl bg-warning-bg border border-border text-warning-text">
              <HardDrive size={20} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="text-3xl sm:text-4xl font-extrabold text-text-primary tracking-tight tabular-nums">
              {formatGigabytes(metrics.totalStorageUsedGb)}
            </span>
            <span className="text-xs text-text-secondary font-medium">
              / {formatGigabytes(metrics.storageQuotaGb)}
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          <div className="w-full bg-surface border border-border rounded-full h-2 overflow-hidden p-0.5">
            <div
              className={`h-full sa-w-${storagePercentage} rounded-full motion-safe:transition-all motion-safe:duration-500 ${
                storagePercentage > 85 ? 'bg-danger' : 'bg-primary'
              }`}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>{t('KPI_QUOTA_USED', { percent: storagePercentage })}</span>
            <span className="text-warning-text font-bold">{t('KPI_ENCRYPTION')}</span>
          </div>
        </div>
      </div>

      {/* 4. Multi-Tenant Isolation Integrity */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-text uppercase tracking-wider">
              {t('KPI_ISOLATION')}
            </span>
            <span className="p-2.5 rounded-xl bg-purple-bg border border-border text-purple-text">
              <Layers size={20} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-success-bg border border-border text-success-text">
              <CheckCircle2 size={13} className="text-success-text" aria-hidden="true" />
              {tenantBadge.label}
            </span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span className="flex items-center gap-1.5 font-medium">
            <RefreshCw size={11} className="text-purple-text motion-safe:animate-spin" aria-hidden="true" />
            {t('KPI_REPLICATION', { status: replicationBadge.label })}
          </span>
          <span className="text-purple-text font-semibold">{t('KPI_ZERO_BLEED_BADGE')}</span>
        </div>
      </div>
    </div>
  );
}
