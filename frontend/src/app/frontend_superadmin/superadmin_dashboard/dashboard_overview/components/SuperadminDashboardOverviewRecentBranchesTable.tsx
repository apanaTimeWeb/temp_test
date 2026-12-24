'use client';
/** Responsibility: Superadmin Dashboard Recent Branches Table; displays newly created branches with capacity, location, manager, and status. */
import Link from 'next/link';
import { GitBranch, MapPin, Users, Building, ArrowUpRight } from 'lucide-react';
import type { SuperadminDashboardRecentBranch } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';

interface SuperadminDashboardOverviewRecentBranchesTableProps {
  branches: SuperadminDashboardRecentBranch[];
}

export default function SuperadminDashboardOverviewRecentBranchesTable({
  branches,
}: SuperadminDashboardOverviewRecentBranchesTableProps) {
  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      {/* Table Header */}
      <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-info-bg border border-border">
            <GitBranch size={18} className="text-info-text" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-text-primary">Recently Created Branches</h2>
            <p className="text-xs text-text-secondary">Operational branches registered across all libraries</p>
          </div>
        </div>

        <Link
          href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BRANCHES}
          className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-info-bg text-xs font-semibold text-info-text hover:text-on-primary hover:bg-primary motion-safe:transition-all shadow-sm motion-safe:active:scale-95 cursor-pointer"
        >
          <span>View All Branches</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>

      {/* Responsive Cards / Table Grid */}
      <div className="p-4 sm:p-6 divide-y divide-border">
        {branches.length === 0 ? (
          <div className="py-6 text-center text-xs text-text-secondary">
            No branches match the current filters.
          </div>
        ) : branches.map((branch) => (
          <div
            key={branch.id}
            className="py-3.5 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3 group"
          >
            {/* Left: Branch & Library Info */}
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-text-primary text-sm group-hover:text-info-text motion-safe:transition-colors">
                  {branch.branchName}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border border-border ${
                    branch.status === 'active'
                      ? 'bg-success-bg text-success-text'
                      : 'bg-warning-bg text-warning-text'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${branch.status === 'active' ? 'bg-success' : 'bg-warning'}`} />
                  {branch.status === 'active' ? 'Active' : 'Setup Pending'}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-text-secondary flex-wrap">
                <span className="flex items-center gap-1 text-text-secondary">
                  <Building size={12} className="text-text-secondary" />
                  {branch.libraryName}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin size={12} className="text-text-secondary" />
                  {branch.city}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-info-text font-medium">
                  <Users size={12} aria-hidden="true" />
                  {(branch.configuredSeats ?? 0) > 0
                    ? `${branch.configuredSeats} / ${branch.seats} seats`
                    : `${branch.seats} cap`}
                </span>
                <span>•</span>
                <span>
                  Manager: <strong className="text-text-primary">{branch.manager}</strong>
                  {branch.managerScope === 'library' && branch.manager !== 'Unassigned' ? (
                    <span className="ms-1 text-xs text-text-secondary">(library)</span>
                  ) : null}
                </span>
              </div>
            </div>

            {/* Right: Meta & Actions */}
            <div className="flex items-center gap-3 self-end md:self-center shrink-0">
              <span className="text-xs text-text-secondary">{branch.createdAt}</span>
              <Link
                href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BRANCHES}
                className="inline-flex min-h-11 px-3 items-center justify-center rounded-lg border border-border bg-info-bg text-xs font-semibold text-info-text hover:text-on-primary hover:bg-primary motion-safe:transition-all"
              >
                <span>Manage</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
