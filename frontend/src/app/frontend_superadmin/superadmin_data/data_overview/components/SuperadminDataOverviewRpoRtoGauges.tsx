// components/SuperadminDataOverviewRpoRtoGauges.tsx
// RESPONSIBILITY: Renders SLA metrics for RPO and RTO, restore sandbox drill status, and trigger controls. No direct fetch.
'use client';

import React from 'react';
import { Clock, Play, RotateCcw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { SuperadminDataOverviewRpoRtoStatus } from '@/app/frontend_superadmin/superadmin_data/data_overview/types/superadmin_data_overview.types';
import { formatTimestamp } from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/superadmin_data_overview_formatters';
import { displayValue } from '@/lib/display_value';

interface SuperadminDataOverviewRpoRtoGaugesProps {
  rpoRto: SuperadminDataOverviewRpoRtoStatus | undefined;
  onSimulateDrill: () => void;
  isSimulatingDrill: boolean;
}

export function SuperadminDataOverviewRpoRtoGauges({
  rpoRto,
  onSimulateDrill,
  isSimulatingDrill,
}: SuperadminDataOverviewRpoRtoGaugesProps) {
  if (!rpoRto) return null;

  const rpoMarginMinutes = Math.max(0, rpoRto.targetRpoMinutes - rpoRto.currentRpoMinutes);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="data_overview-rpo-rto-gauges">
      {/* ── RPO (Recovery Point Objective) ── */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-card flex flex-col justify-between space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-purple-bg text-purple-text">
              <Clock size={20} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-text-primary">Recovery Point Objective (RPO)</h3>
              <p className="text-xs text-text-secondary">Maximum tolerable data loss interval</p>
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 shrink-0 ${
              rpoRto.rpoStatus === 'COMPLIANT'
                ? 'bg-success-bg text-success-text'
                : 'bg-danger-bg text-danger-text'
            }`}
          >
            {rpoRto.rpoStatus === 'COMPLIANT' ? <CheckCircle2 size={12} aria-hidden="true" /> : <AlertTriangle size={12} aria-hidden="true" />}
            {rpoRto.rpoStatus}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 py-2 border-y border-border">
          <div>
            <div className="text-xs font-semibold text-text-secondary uppercase">Target RPO SLA</div>
            <div className="text-xl font-black text-text-primary mt-0.5 tabular-nums">
              ≤ {displayValue(rpoRto.targetRpoMinutes)} mins
            </div>
            <div className="text-xs text-text-secondary">Continuous WAL stream</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-text-secondary uppercase">Actual Current RPO</div>
            <div className="text-xl font-black text-success-text mt-0.5 tabular-nums">
              {displayValue(rpoRto.currentRpoMinutes)} mins
            </div>
            <div className="text-xs text-success-text font-medium">
              Safe buffer: {rpoMarginMinutes}m margin
            </div>
          </div>
        </div>

        <div className="text-xs text-text-secondary bg-surface p-3 rounded-lg border border-border">
          <span className="text-text-primary font-semibold">Tenant Isolation Guarantee: </span>
          WAL logs are segmented by tenant partition namespace. Restoring a point-in-time state for any single library executes without locking or rewinding sibling tenant databases.
        </div>
      </div>

      {/* ── RTO (Recovery Time Objective) & Restore Testing ── */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-card flex flex-col justify-between space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-success-bg text-success-text">
              <RotateCcw size={20} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-text-primary">Recovery Time Objective (RTO)</h3>
              <p className="text-xs text-text-secondary">Maximum downtime duration until restore completion</p>
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 shrink-0 ${
              rpoRto.rtoStatus === 'COMPLIANT'
                ? 'bg-success-bg text-success-text'
                : 'bg-danger-bg text-danger-text'
            }`}
          >
            {rpoRto.rtoStatus === 'COMPLIANT' ? <CheckCircle2 size={12} aria-hidden="true" /> : <AlertTriangle size={12} aria-hidden="true" />}
            {rpoRto.rtoStatus}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 py-2 border-y border-border">
          <div>
            <div className="text-xs font-semibold text-text-secondary uppercase">Target RTO SLA</div>
            <div className="text-xl font-black text-text-primary mt-0.5 tabular-nums">
              ≤ {displayValue(rpoRto.targetRtoMinutes)} mins
            </div>
            <div className="text-xs text-text-secondary">Full platform failover</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-text-secondary uppercase">Tested Sandbox RTO</div>
            <div className="text-xl font-black text-success-text mt-0.5 tabular-nums">
              {displayValue(rpoRto.testedRtoMinutes)} mins
            </div>
            <div className="text-xs text-success-text font-medium">Pass Rate: {rpoRto.lastDrillPassRate}%</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-surface p-3 rounded-lg border border-border">
          <div>
            <div className="text-xs text-text-secondary">Next Scheduled Automated Drill:</div>
            <div className="text-xs font-semibold text-text-primary">{formatTimestamp(rpoRto.nextScheduledDrill)}</div>
          </div>
          <button
            type="button"
            onClick={onSimulateDrill}
            disabled={isSimulatingDrill}
            className="w-full sm:w-auto group inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all motion-safe:duration-200 shadow-card motion-safe:hover:scale-[1.01] motion-safe:active:scale-[0.98] disabled:opacity-50 cursor-pointer min-w-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="data_overview-run-drill-btn"
          >
            {isSimulatingDrill ? (
              <>
                <RotateCcw size={13} className="motion-safe:animate-spin text-on-primary" aria-hidden="true" />
                <span>Drill Running...</span>
              </>
            ) : (
              <>
                <span className="p-1 rounded-md bg-surface text-text-primary border border-border motion-safe:group-hover:scale-110 motion-safe:transition-transform">
                  <Play size={12} className="fill-current" aria-hidden="true" />
                </span>
                <span>Run Sandbox Drill</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
