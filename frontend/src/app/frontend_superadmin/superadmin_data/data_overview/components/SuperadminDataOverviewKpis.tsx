// components/SuperadminDataOverviewKpis.tsx
// RESPONSIBILITY: Renders honest KPI cards for Superadmin Data Overview (no fake HA/AES/quota/verified badges). No API calls.
'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Database, HardDrive, Layers, RefreshCw, ShieldCheck } from 'lucide-react';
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

  const hasQuota = typeof metrics.storageQuotaGb === 'number' && metrics.storageQuotaGb > 0;
  const storagePercentage = hasQuota
    ? Math.min(100, Math.max(0, Math.round((metrics.totalStorageUsedGb / (metrics.storageQuotaGb as number)) * 100)))
    : 0;
  const replicaCount = metrics.replicaCount ?? 0;
  const replicationBadge = getStatusBadgeVariant(metrics.replicationHealth);
  const integrityBadge = getStatusBadgeVariant(metrics.tenantIsolationIntegrity);
  const isVerified = metrics.tenantIsolationIntegrity === 'VERIFIED' || metrics.tenantIsolationIntegrity === 'VERIFIED_100_PERCENT';
  const isIntegrityFail = metrics.tenantIsolationIntegrity === 'ATTENTION_REQUIRED';
  const scoreTone = metrics.platformDrScore >= 75 ? 'text-success-text' : metrics.platformDrScore >= 40 ? 'text-warning-text' : 'text-danger-text';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5" data-testid="data_overview-kpis-grid">
      {/* 1. DR Readiness Score */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${scoreTone}`}>{t('KPI_READINESS')}</span>
            <span className="p-2.5 rounded-xl bg-surface border border-border text-text-primary">
              <ShieldCheck size={18} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-4 flex flex-wrap items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-text-primary tracking-tight tabular-nums">
              {displayValue(metrics.platformDrScore)}%
            </span>
            <span className={`text-xs px-2.5 py-0.5 rounded-full border border-border font-bold ${replicaCount > 0 ? 'bg-success-bg text-success-text' : 'bg-warning-bg text-warning-text'}`}>
              {replicaCount > 0 ? t('KPI_HA_BADGE', { count: replicaCount }) : t('KPI_SINGLE_NODE_BADGE')}
            </span>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-2 text-xs text-text-secondary">
          <span className="flex items-center gap-1.5 font-medium truncate">
            <span className={`w-2 h-2 rounded-full shrink-0 inline-block ${replicationBadge.dot}`} aria-hidden="true" />
            {replicationBadge.label}
          </span>
          <span className="text-text-secondary font-semibold shrink-0">
            {metrics.backupEngineAvailable === false ? t('KPI_ENGINE_MISSING') : t('KPI_ENGINE_READY')}
          </span>
        </div>
      </div>

      {/* 2. Verified Backups */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-info-text uppercase tracking-wider">{t('KPI_SNAPSHOTS')}</span>
            <span className="p-2.5 rounded-xl bg-info-bg border border-border text-info-text">
              <Database size={18} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-4 flex flex-wrap items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-text-primary tracking-tight tabular-nums">
              {displayValue(metrics.totalSnapshotsCount)}
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-info-bg border border-border text-info-text font-bold">
              {t('KPI_POLICIES', { count: metrics.activeSchedulesCount })}
            </span>
            {(metrics.queuedSnapshotsCount ?? 0) > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-warning-bg border border-border text-warning-text font-bold">
                {t('KPI_QUEUED', { count: metrics.queuedSnapshotsCount ?? 0 })}
              </span>
            )}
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
            <span className="text-xs font-bold text-warning-text uppercase tracking-wider">{t('KPI_STORAGE')}</span>
            <span className="p-2.5 rounded-xl bg-warning-bg border border-border text-warning-text">
              <HardDrive size={18} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-4 flex flex-wrap items-baseline gap-1.5">
            <span className="text-3xl sm:text-4xl font-extrabold text-text-primary tracking-tight tabular-nums">
              {formatGigabytes(metrics.totalStorageUsedGb, metrics.totalStorageUsedMb)}
            </span>
            {hasQuota && (
              <span className="text-xs text-text-secondary font-medium">
                / {formatGigabytes(metrics.storageQuotaGb as number)}
              </span>
            )}
          </div>
        </div>
        <div className="mt-4 space-y-1.5">
          {hasQuota && (
            <div className="w-full bg-surface border border-border rounded-full h-2 overflow-hidden p-0.5">
              <div
                role="progressbar"
                aria-valuenow={storagePercentage}
                aria-valuemin={0}
                aria-valuemax={100}
                style={{ width: `${storagePercentage}%` }}
                className={`h-full rounded-full motion-safe:transition-all motion-safe:duration-500 ${storagePercentage > 85 ? 'bg-danger' : 'bg-primary'}`}
              />
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-xs text-text-secondary pt-1">
            <span>{hasQuota ? t('KPI_QUOTA_USED', { percent: storagePercentage }) : t('KPI_NO_QUOTA')}</span>
            <span className="text-warning-text font-bold shrink-0">
              {metrics.encryptionActive ? t('KPI_ENCRYPTED_BADGE') : t('KPI_ENCRYPTION')}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Backup Integrity Status */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-text uppercase tracking-wider">{t('KPI_ISOLATION')}</span>
            <span className="p-2.5 rounded-xl bg-purple-bg border border-border text-purple-text">
              <Layers size={18} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border border-border ${integrityBadge.bg} ${integrityBadge.text}`}>
              {isVerified ? <CheckCircle2 size={13} aria-hidden="true" /> : <AlertTriangle size={13} aria-hidden="true" />}
              {integrityBadge.label}
            </span>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-2 text-xs text-text-secondary">
          <span className="flex items-center gap-1.5 font-medium truncate">
            <RefreshCw size={11} className={isIntegrityFail ? 'text-danger-text' : 'text-purple-text'} aria-hidden="true" />
            {t('KPI_REPLICATION', { status: replicationBadge.label })}
          </span>
          <span className="text-purple-text font-semibold shrink-0">{t('KPI_ZERO_BLEED_BADGE')}</span>
        </div>
      </div>
    </div>
  );
}
