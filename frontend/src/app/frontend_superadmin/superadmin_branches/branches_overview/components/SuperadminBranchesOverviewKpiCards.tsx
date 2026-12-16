'use client';
// RESPONSIBILITY: Display top metrics for Branch Management.
import { GitBranch, CheckCircle2, ShieldAlert, XCircle, Armchair } from 'lucide-react';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

interface SuperadminBranchesOverviewKpiCardsProps {
  branches: SuperadminBranchRecord[];
}

export default function SuperadminBranchesOverviewKpiCards({ branches }: SuperadminBranchesOverviewKpiCardsProps) {
  const total = branches.length;
  const active = branches.filter((b) => b.status === 'active').length;
  const suspended = branches.filter((b) => b.status === 'suspended').length;
  const closed = branches.filter((b) => b.status === 'closed').length;
  const totalSeats = branches.reduce((sum, b) => sum + (b.capacity || 0), 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4" aria-label="Branch Statistics">
      {/* Total Branches */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-card hover:border-border motion-safe:transition-colors">
        <div className="flex items-center justify-between text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Total Branches</span>
          <GitBranch size={16} className="text-primary" />
        </div>
        <p className="text-2xl font-black text-text-primary">{total}</p>
        <p className="text-xs text-text-secondary mt-1">Across all registered libraries</p>
      </div>

      {/* Active Branches */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-card hover:border-border-focus motion-safe:transition-colors">
        <div className="flex items-center justify-between text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Active</span>
          <CheckCircle2 size={16} className="text-success-text" />
        </div>
        <p className="text-2xl font-black text-text-primary">{active}</p>
        <p className="text-xs text-success-text mt-1">{Math.round((active / Math.max(1, total)) * 100)}% Operational</p>
      </div>

      {/* Suspended */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-card hover:border-border-focus motion-safe:transition-colors">
        <div className="flex items-center justify-between text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Suspended</span>
          <ShieldAlert size={16} className="text-danger-text" />
        </div>
        <p className="text-2xl font-black text-text-primary">{suspended}</p>
        <p className="text-xs text-danger-text mt-1">Isolated access block</p>
      </div>

      {/* Closed / Archived */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-card hover:border-border-focus motion-safe:transition-colors">
        <div className="flex items-center justify-between text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Closed / Archived</span>
          <XCircle size={16} className="text-text-secondary" />
        </div>
        <p className="text-2xl font-black text-text-primary">{closed}</p>
        <p className="text-xs text-text-secondary mt-1">Safely soft-archived</p>
      </div>

      {/* Total Capacity */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-card hover:border-border-focus motion-safe:transition-colors">
        <div className="flex items-center justify-between text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Total Seats</span>
          <Armchair size={16} className="text-warning-text" />
        </div>
        <p className="text-2xl font-black text-warning-text">{Number(totalSeats ?? 0).toLocaleString()}</p>
        <p className="text-xs text-muted mt-1">Across all branches</p>
      </div>
    </div>
  );
}
