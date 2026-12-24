// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx
'use client';

/**
 * @file SuperadminDataRestoreOperationsSandboxDrillCard.tsx
 * @description Sandbox Restore Testing & Automated Disaster Recovery Verification Card.
 */

import React from 'react';
import { Activity, Play, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { RestoreDrillRecord } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/types/superadmin_data_restore_operations.types';
import { formatTimestamp, formatRtoDuration } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/utils/superadmin_data_restore_operations_formatters';
import { SLA_TARGETS } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/constants/superadmin_data_restore_operations.constants';

interface SandboxDrillCardProps {
  lastDrill?: RestoreDrillRecord | null;
  hasSnapshots: boolean;
  onTriggerDrill: () => void;
  isTriggering: boolean;
}

export function SuperadminDataRestoreOperationsSandboxDrillCard({
  lastDrill,
  hasSnapshots,
  onTriggerDrill,
  isTriggering,
}: SandboxDrillCardProps) {
  const t = useTranslations('SUPERADMIN_DATA_RESTORE_OPERATIONS');
  const isPassed = lastDrill?.status === 'PASSED';
  const rtoMinutes = lastDrill?.simulatedRtoMinutes ?? null;
  const hasMeasuredRto = rtoMinutes !== null && rtoMinutes !== undefined;
  const isRtoCompliant = hasMeasuredRto ? rtoMinutes <= SLA_TARGETS.MAX_RTO_MINUTES : null;

  return (
    <div className="p-5 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-info-bg text-info-text">
            <Activity className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              {t('drill_title')}
            </h2>
            <p className="text-xs text-text-secondary">
              {t('drill_desc')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onTriggerDrill}
          disabled={isTriggering || !hasSnapshots}
          title={!hasSnapshots ? t('drill_need_snapshot_hint') : undefined}
          className="w-full sm:w-auto min-h-11 group inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-card motion-safe:hover:scale-[1.01] motion-safe:active:scale-[0.98] motion-safe:transition-all motion-safe:duration-200 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <span className="p-1 rounded-md bg-surface text-text-primary border border-border motion-safe:group-hover:scale-110 motion-safe:transition-transform">
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          </span>
          <span>{isTriggering ? t('drill_running') : t('drill_trigger')}</span>
        </button>
      </div>
      {!hasSnapshots && (
        <p className="text-xs text-warning-text pt-3">{t('drill_need_snapshot_hint')}</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
        {/* Verification Status */}
        <div className="p-3.5 rounded-xl bg-surface border border-border">
          <span className="text-xs font-medium text-text-secondary">{t('drill_status_label')}</span>
          <div className="flex items-center gap-2 mt-2">
            {isPassed ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success-text">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                {t('drill_verified_passed')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning-text">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                {lastDrill?.status ?? t('drill_pending')}
              </span>
            )}
          </div>
          <span className="text-xs text-text-secondary block mt-1">
            {t('drill_last')} {formatTimestamp(lastDrill?.executedAt)}
          </span>
        </div>

        {/* Simulated RTO */}
        <div className="p-3.5 rounded-xl bg-surface border border-border">
          <span className="text-xs font-medium text-text-secondary">{t('drill_rto_label')}</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-lg font-bold text-text-primary tabular-nums">
              {hasMeasuredRto ? formatRtoDuration(rtoMinutes) : '—'}
            </span>
            <span className="text-xs text-text-secondary">
              {t('drill_sla_prefix', { minutes: SLA_TARGETS.MAX_RTO_MINUTES })}
            </span>
          </div>
          <span
            className={`text-xs font-medium block mt-1 ${
              isRtoCompliant === null
                ? 'text-text-secondary'
                : isRtoCompliant
                  ? 'text-success-text'
                  : 'text-danger-text'
            }`}
          >
            {isRtoCompliant === null
              ? t('drill_not_tested')
              : isRtoCompliant
                ? t('drill_sla_ok')
                : t('drill_sla_exceeded')}
          </span>
        </div>

        {/* Checksum Matching */}
        <div className="p-3.5 rounded-xl bg-surface border border-border">
          <span className="text-xs font-medium text-text-secondary">{t('drill_integrity_label')}</span>
          <div className="flex items-center gap-2 mt-2">
            {lastDrill?.checksumMatch ? (
              <CheckCircle2 className="w-4 h-4 text-success-text shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-warning-text shrink-0" aria-hidden="true" />
            )}
            <span className="text-xs font-semibold text-text-primary">
              {lastDrill
                ? lastDrill.checksumMatch
                  ? t('drill_bit_identical')
                  : t('drill_unverified')
                : t('drill_awaiting')}
            </span>
          </div>
          <span className="text-xs text-text-secondary block mt-1">
            {lastDrill?.checksumMatch ? t('drill_zero_bitrot') : t('drill_run_hint')}
          </span>
        </div>

        {/* Tenant Isolation Drill Pass */}
        <div className="p-3.5 rounded-xl bg-surface border border-border">
          <span className="text-xs font-medium text-text-secondary">{t('drill_isolation_label')}</span>
          <div className="flex items-center gap-2 mt-2">
            <Clock className={`w-4 h-4 shrink-0 ${lastDrill?.tenantIsolationPass ? 'text-success-text' : 'text-text-secondary'}`} aria-hidden="true" />
            <span className="text-xs font-semibold text-text-primary">
              {lastDrill
                ? lastDrill.tenantIsolationPass
                  ? t('drill_zero_bleed')
                  : t('drill_isolation_warn')
                : t('drill_partition_ready')}
            </span>
          </div>
          <span className="text-xs text-text-secondary block mt-1">{t('drill_namespace_hint')}</span>
        </div>
      </div>
    </div>
  );
}
