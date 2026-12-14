'use client';

import { ScrollText, PlusCircle, Trash2, Users } from 'lucide-react';

interface SuperadminAuditLogsOverviewKpiCardsProps {
  stats: {
    total: number;
    createdCount: number;
    deletedCount: number;
    uniqueActors: number;
  };
}

export default function SuperadminAuditLogsOverviewKpiCards({ stats }: SuperadminAuditLogsOverviewKpiCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="rounded-2xl border border-primary-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Total Audit Logs</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary-border bg-primary-subtle text-primary-text shadow-inner">
            <ScrollText size={18} />
          </div>
        </div>
        <div className="text-3xl font-extrabold text-text-primary tabular-nums">{stats.total}</div>
        <div className="text-xs text-text-secondary mt-1">Immutable WORM storage</div>
      </div>

      <div className="rounded-2xl border border-success-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Created Records</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-success-border bg-success-bg text-success-text shadow-inner">
            <PlusCircle size={18} />
          </div>
        </div>
        <div className="text-3xl font-extrabold text-success-text tabular-nums">{stats.createdCount}</div>
        <div className="text-xs text-text-secondary mt-1">Entity inserts & onboardings</div>
      </div>

      <div className="rounded-2xl border border-danger-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Deleted Records</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-danger-border bg-danger-bg text-danger-text shadow-inner">
            <Trash2 size={18} />
          </div>
        </div>
        <div className="text-3xl font-extrabold text-danger-text tabular-nums">{stats.deletedCount}</div>
        <div className="text-xs text-text-secondary mt-1">Permanent removals & expiries</div>
      </div>

      <div className="rounded-2xl border border-info-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Distinct Actors</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-info-border bg-info-bg text-info-text shadow-inner">
            <Users size={18} />
          </div>
        </div>
        <div className="text-3xl font-extrabold text-info-text tabular-nums">{stats.uniqueActors}</div>
        <div className="text-xs text-text-secondary mt-1">Audited administrators</div>
      </div>
    </div>
  );
}