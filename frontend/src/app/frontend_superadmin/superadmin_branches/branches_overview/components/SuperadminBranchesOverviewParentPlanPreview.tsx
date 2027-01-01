'use client';
// RESPONSIBILITY: Read-only Parent Library Plan, remaining Branch/Seat/Locker quotas, and Admin/Manager module preview for Branch Creation.
// FLOW: SuperadminBranchesOverviewCreateModal -> SuperadminBranchesOverviewParentPlanPreview
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import type {
  SuperadminBranchPortalPreview,
  SuperadminLibraryOption,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

interface ParentPlanPreviewProps {
  library: SuperadminLibraryOption;
}

function fmtQuota(used: number | undefined, limit: number | null | undefined): string {
  const safeUsed = used ?? 0;
  if (limit === null || limit === undefined) return `${safeUsed} / Unlimited`;
  return `${safeUsed} / ${limit}`;
}

function PortalChipBlock({ title, preview }: { title: string; preview: SuperadminBranchPortalPreview }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-text-primary">{title}</span>
        <span className="text-xs font-mono text-text-secondary">
          {preview.enabled.length} ON / {preview.locked.length} Locked
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto scrollbar-thin">
        {preview.enabled.map((m) => (
          <span
            key={m.moduleId}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text"
          >
            <CheckCircle2 size={14} strokeWidth={2} className="shrink-0" />
            <span>{m.name}</span>
          </span>
        ))}
        {preview.locked.map((m) => (
          <span
            key={m.moduleId}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-xs font-medium text-text-secondary"
          >
            <Lock size={14} strokeWidth={2} className="shrink-0" />
            <span>{m.name}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function SuperadminBranchesOverviewParentPlanPreview({ library }: ParentPlanPreviewProps) {
  const planLabel = library.planName ?? library.plan ?? 'No Active Plan';
  const tierLabel = library.planTier ?? 'Starter';
  const subStatus = library.subscriptionStatus ?? 'NONE';
  const branchLimitDisplay = library.branchLimit !== undefined ? library.branchLimit : library.maxBranchesAllowed;

  return (
    <div
      data-testid="superadmin_branches_overview-parent-plan-preview"
      className="rounded-xl border border-border bg-surface p-3.5 space-y-3 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <ShieldCheck size={18} strokeWidth={2} className="text-primary-text shrink-0" />
          <span className="font-bold text-text-primary">Library Plan: {planLabel}</span>
          <span className="rounded bg-card border border-border px-2 py-0.5 font-mono text-text-secondary">
            {tierLabel} · {subStatus}
          </span>
          {library.planActive === false && (
            <span
              data-testid="superadmin_branches_overview-plan-inactive-badge"
              className="rounded border border-warning bg-warning-bg px-2 py-0.5 text-xs font-semibold text-warning-text"
            >
              Inactive / Retired Plan
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/superadmin/superadmin_features/features_overview"
            data-testid="superadmin_branches_overview-feature-overrides-link"
            className="inline-flex items-center gap-1 font-semibold text-text-secondary hover:text-text-primary hover:underline"
          >
            <span>Feature Overrides</span>
            <ArrowUpRight size={14} strokeWidth={2} />
          </Link>
          <Link
            href="/superadmin/superadmin_subscriptions/subscriptions_overview"
            data-testid="superadmin_branches_overview-change-plan-link"
            className="inline-flex items-center gap-1 font-bold text-primary-text hover:underline"
          >
            <span>Change Plan</span>
            <ArrowUpRight size={14} strokeWidth={2} />
          </Link>
        </div>
      </div>

      <p className="text-text-secondary">
        Plan applies across the entire Library — branch, seat, and locker quotas plus Admin/Manager modules are inherited automatically (use Feature Overrides for per-branch module exceptions).
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="rounded-lg border border-border bg-card px-3 py-2 flex items-center justify-between">
          <span className="text-text-secondary">Branches Quota</span>
          <strong className="font-mono text-text-primary">{fmtQuota(library.currentBranchCount, branchLimitDisplay)}</strong>
        </div>
        <div className="rounded-lg border border-border bg-card px-3 py-2 flex items-center justify-between">
          <span className="text-text-secondary">Seats Quota</span>
          <strong className="font-mono text-text-primary">{fmtQuota(library.usedSeats, library.seatLimit)}</strong>
        </div>
        <div className="rounded-lg border border-border bg-card px-3 py-2 flex items-center justify-between">
          <span className="text-text-secondary">Lockers Quota</span>
          <strong className="font-mono text-text-primary">{fmtQuota(library.usedLockers, library.lockerLimit)}</strong>
        </div>
      </div>

      {(library.adminModules || library.managerModules) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {library.adminModules && <PortalChipBlock title="Admin Portal Modules" preview={library.adminModules} />}
          {library.managerModules && <PortalChipBlock title="Manager Portal Modules" preview={library.managerModules} />}
        </div>
      )}
    </div>
  );
}
