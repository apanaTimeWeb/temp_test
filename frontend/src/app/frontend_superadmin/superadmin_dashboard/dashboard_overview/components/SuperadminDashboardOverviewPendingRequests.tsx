'use client';
/** Responsibility: Superadmin Dashboard Pending Requests; manages approval workflows for branch creation and plan upgrade requests. */
import Link from 'next/link';
import { GitBranch, ArrowUpCircle, Check, ArrowUpRight, Clock, Building, ShieldCheck } from 'lucide-react';
import type {
  SuperadminDashboardPendingBranchRequest,
  SuperadminDashboardPendingUpgradeRequest,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';

interface SuperadminDashboardOverviewPendingRequestsProps {
  branchRequests: SuperadminDashboardPendingBranchRequest[];
  upgradeRequests: SuperadminDashboardPendingUpgradeRequest[];
}

export default function SuperadminDashboardOverviewPendingRequests({
  branchRequests,
  upgradeRequests,
}: SuperadminDashboardOverviewPendingRequestsProps) {
  return (
    <section aria-label="Pending Administrative Requests" className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
      {/* ─── Pending Branch Creation Requests ─── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-info-bg border border-border text-info-text">
                <GitBranch size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 flex-wrap">
                  <span>Pending Branch Creation Requests</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-info-bg text-info-text border border-border">
                    {branchRequests.length} Pending
                  </span>
                </h3>
                <p className="text-xs text-text-secondary">Libraries seeking approval to launch new branches</p>
              </div>
            </div>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BRANCHES}
              className="text-xs font-semibold text-info-text hover:opacity-80 flex items-center gap-1 motion-safe:transition-colors"
            >
              <span>View All</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {/* List of Branch Requests */}
          <div className="mt-4 space-y-3">
            {branchRequests.length === 0 ? (
              <div className="p-4 rounded-xl border border-border bg-surface text-center text-xs text-text-secondary">
                No pending branch creation requests.
              </div>
            ) : branchRequests.map((req) => (
              <div
                key={req.id}
                className="group p-3.5 rounded-xl border border-border bg-surface hover:bg-surface-hover hover:border-border-focus motion-safe:transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-text-primary group-hover:text-info-text motion-safe:transition-colors">
                      {req.branchName}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-info-bg text-info-text border border-border">
                      {req.seats} Seats
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-text-secondary flex-wrap">
                    <span className="flex items-center gap-1">
                      <Building size={11} className="text-text-secondary" />
                      {req.libraryName}
                    </span>
                    <span>•</span>
                    <span>{req.city}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-xs text-text-secondary">
                      <Clock size={10} />
                      {req.requestedAt}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <Link
                    href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BRANCHES}
                    className="inline-flex min-h-11 items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-sm motion-safe:transition-all cursor-pointer"
                  >
                    <Check size={12} />
                    <span>Approve</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>Branch allocation policy: Automatic SLA limit within 24h</span>
          <Link href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BRANCHES} className="text-info-text hover:underline">
            Manage Limits
          </Link>
        </div>
      </div>

      {/* ─── Pending Upgrade Requests ─── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-purple-bg border border-border text-purple-text">
                <ArrowUpCircle size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 flex-wrap">
                  <span>Pending Upgrade Requests</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-bg text-purple-text border border-border">
                    {upgradeRequests.length} Requests
                  </span>
                </h3>
                <p className="text-xs text-text-secondary">Tenants requesting tier expansion and feature unlocks</p>
              </div>
            </div>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.PLANS}
              className="text-xs font-semibold text-purple-text hover:opacity-80 flex items-center gap-1 motion-safe:transition-colors"
            >
              <span>View All</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {/* List of Upgrade Requests */}
          <div className="mt-4 space-y-3">
            {upgradeRequests.length === 0 ? (
              <div className="p-4 rounded-xl border border-border bg-surface text-center text-xs text-text-secondary">
                No pending plan upgrade requests.
              </div>
            ) : upgradeRequests.map((req) => (
              <div
                key={req.id}
                className="group p-3.5 rounded-xl border border-border bg-surface hover:bg-surface-hover hover:border-border-focus motion-safe:transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-text-primary group-hover:text-purple-text motion-safe:transition-colors">
                      {req.libraryName}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-success-bg text-success-text border border-border">
                      {req.priceDelta || 'Quote pending'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-text-secondary flex-wrap">
                    <span className="text-text-secondary line-through text-xs">{req.currentPlan}</span>
                    <span className="text-purple-text font-semibold text-xs">➔ {req.requestedPlan}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-xs text-text-secondary">
                      <Clock size={10} />
                      {req.requestedAt}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <Link
                    href={req.href || SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.PLANS}
                    className="inline-flex min-h-11 items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-sm motion-safe:transition-all cursor-pointer"
                  >
                    <ShieldCheck size={12} aria-hidden="true" />
                    <span>Review Request</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>{upgradeRequests.length} pending upgrade request(s) in queue</span>
          <Link href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BILLING} className="text-purple-text hover:underline">
            Billing Engine
          </Link>
        </div>
      </div>
    </section>
  );
}
