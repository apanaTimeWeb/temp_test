// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx
'use client';

/**
 * @file SuperadminDataRestoreOperationsSandboxDrillCard.tsx
 * @description Sandbox Restore Testing & Automated Disaster Recovery Verification Card.
 */

import React from 'react';
import { Activity, Play, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import type { RestoreDrillRecord } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/types/superadmin_data_restore_operations.types';
import { formatTimestamp, formatRtoDuration } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/utils/superadmin_data_restore_operations_formatters';
import { SLA_TARGETS } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/constants/superadmin_data_restore_operations.constants';

interface SandboxDrillCardProps {
  lastDrill?: RestoreDrillRecord | null;
  onTriggerDrill: () => void;
  isTriggering: boolean;
}

export function SuperadminDataRestoreOperationsSandboxDrillCard({
  lastDrill,
  onTriggerDrill,
  isTriggering,
}: SandboxDrillCardProps) {
  const isPassed = lastDrill?.status === 'PASSED';
  const rtoMinutes = lastDrill?.simulatedRtoMinutes ?? 0;
  const isRtoCompliant = rtoMinutes <= SLA_TARGETS.MAX_RTO_MINUTES;

  return (
    <div className="p-5 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-info-bg text-info-text">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              Automated Restore Verification & Sandbox Drills
            </h2>
            <p className="text-xs text-text-secondary">
              Proves recovery readiness in an isolated staging sandbox without touching live tenant data.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onTriggerDrill}
          disabled={isTriggering}
          className="w-full sm:w-auto group inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-xl shadow-card motion-safe:hover:scale-[1.01] motion-safe:active:scale-[0.98] motion-safe:transition-all motion-safe:duration-200 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <span className="p-1 rounded-md bg-surface text-text-primary border border-border/30 motion-safe:group-hover:scale-110 motion-safe:transition-transform">
            <Play className="w-3.5 h-3.5 fill-current" />
          </span>
          <span>{isTriggering ? 'Running Sandbox Drill...' : 'Trigger Disaster Drill'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
        {/* Verification Status */}
        <div className="p-3.5 rounded-xl bg-surface border border-border">
          <span className="text-xs font-medium text-text-secondary">Drill Status</span>
          <div className="flex items-center gap-2 mt-2">
            {isPassed ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success-text">
                <CheckCircle2 className="w-4 h-4" />
                VERIFIED & PASSED
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning-text">
                <AlertTriangle className="w-4 h-4" />
                {lastDrill?.status ?? 'DRILL PENDING'}
              </span>
            )}
          </div>
          <span className="text-xs text-text-secondary block mt-1">
            Last: {formatTimestamp(lastDrill?.executedAt)}
          </span>
        </div>

        {/* Simulated RTO */}
        <div className="p-3.5 rounded-xl bg-surface border border-border">
          <span className="text-xs font-medium text-text-secondary">Simulated Recovery (RTO)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-lg font-bold text-text-primary">
              {formatRtoDuration(rtoMinutes)}
            </span>
            <span className="text-xs text-text-secondary">
              (SLA: ≤ {SLA_TARGETS.MAX_RTO_MINUTES}m)
            </span>
          </div>
          <span
            className={`text-xs font-medium block mt-1 ${
              isRtoCompliant ? 'text-success-text' : 'text-danger-text'
            }`}
          >
            {isRtoCompliant ? 'Within SLA threshold' : 'SLA Target Exceeded'}
          </span>
        </div>

        {/* Checksum Matching */}
        <div className="p-3.5 rounded-xl bg-surface border border-border">
          <span className="text-xs font-medium text-text-secondary">Cryptographic Integrity</span>
          <div className="flex items-center gap-2 mt-2">
            {lastDrill?.checksumMatch ? (
              <CheckCircle2 className="w-4 h-4 text-success-text shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-warning-text shrink-0" />
            )}
            <span className="text-xs font-semibold text-text-primary">
              {lastDrill
                ? lastDrill.checksumMatch
                  ? 'SHA-256 Bit-Identical'
                  : 'Checksum Unverified'
                : 'Awaiting First Drill'}
            </span>
          </div>
          <span className="text-xs text-text-secondary block mt-1">
            {lastDrill?.checksumMatch ? 'Zero bitrot or data corruption' : 'Run drill or verify snapshot checksum'}
          </span>
        </div>

        {/* Tenant Isolation Drill Pass */}
        <div className="p-3.5 rounded-xl bg-surface border border-border">
          <span className="text-xs font-medium text-text-secondary">Tenant Isolation Check</span>
          <div className="flex items-center gap-2 mt-2">
            <Clock className={`w-4 h-4 shrink-0 ${lastDrill?.tenantIsolationPass ? 'text-success-text' : 'text-text-secondary'}`} />
            <span className="text-xs font-semibold text-text-primary">
              {lastDrill
                ? lastDrill.tenantIsolationPass
                  ? 'Zero Bleed Verified'
                  : 'Isolation Attention Required'
                : 'Schema Partition Ready'}
            </span>
          </div>
          <span className="text-xs text-text-secondary block mt-1">Isolated PostgreSQL tenant namespace</span>
        </div>
      </div>
    </div>
  );
}
