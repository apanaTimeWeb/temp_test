'use client';

import React from 'react';
import { CheckCircle2, GitBranch, RotateCcw, Tag } from 'lucide-react';
import type { DeploymentRecord } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthKillswitchesConfig';

interface SuperadminSystemHealthDeploymentsGridProps {
  deployments: DeploymentRecord[];
  rollingBackSha: string | null;
  onRollback: (record: DeploymentRecord) => void;
}

export default function SuperadminSystemHealthDeploymentsGrid({
  deployments,
  rollingBackSha,
  onRollback,
}: SuperadminSystemHealthDeploymentsGridProps) {
  return (
    <div className="relative z-10 flex flex-col gap-3.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
          <GitBranch size={15} className="text-info-text" />
          <span>Recent Production Deployments</span>
        </h3>
        <span className="text-xs font-mono text-text-secondary bg-surface px-2 py-0.5 rounded-md border border-border">
          Auto-rollback on 5xx spike
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {deployments.map((dep) => {
          const isLive = dep.status === 'Live';
          const isRolling = rollingBackSha === dep.commitSha;
          return (
            <div
              key={dep.commitSha}
              className={`group relative overflow-hidden rounded-2xl p-4 motion-safe:transition-all motion-safe:duration-300 flex flex-col justify-between ${
                isLive
                  ? 'border border-success-border bg-card shadow-card'
                  : 'border border-border bg-surface hover:border-border-focus hover:bg-surface-hover'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <Tag size={13} className={isLive ? 'text-success-text' : 'text-text-secondary'} />
                  <span className="font-mono text-xs font-bold text-text-primary">{dep.version}</span>
                  <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-xs text-text-secondary">
                    {dep.commitSha}
                  </span>
                </div>

                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wider border shrink-0 ${
                    isLive
                      ? 'border-success-border bg-success-bg text-success-text shadow-xs'
                      : 'border-border bg-surface text-text-secondary'
                  }`}
                >
                  {dep.status}
                </span>
              </div>

              <p className="text-xs text-text-secondary mb-3 leading-relaxed">{dep.notes}</p>

              <div className="flex items-center justify-between text-xs text-text-secondary font-mono pt-2.5 border-t border-border">
                <span className="truncate text-xs">
                  By <strong className="text-text-primary font-medium">{dep.author}</strong>
                </span>

                {!isLive ? (
                  <button
                    type="button"
                    onClick={() => onRollback(dep)}
                    disabled={isRolling}
                    className="inline-flex items-center gap-1 rounded-lg border border-warning-border bg-warning-bg hover:bg-surface-hover text-warning-text px-2.5 py-1 text-xs font-semibold shadow-xs motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer disabled:opacity-50 shrink-0"
                    title="Rollback cluster to this release"
                  >
                    <RotateCcw size={11} className={isRolling ? 'motion-safe:animate-spin' : ''} />
                    <span>{isRolling ? 'Rolling...' : 'Rollback'}</span>
                  </button>
                ) : (
                  <span className="text-xs text-success-text font-semibold flex items-center gap-1">
                    <CheckCircle2 size={11} /> Active Build
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
