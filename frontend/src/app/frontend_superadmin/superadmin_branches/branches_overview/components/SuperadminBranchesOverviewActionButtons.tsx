'use client';
// RESPONSIBILITY: Render single-line horizontal action buttons for each branch row.
import Link from 'next/link';
import { Eye, Edit2, ShieldAlert, CheckCircle2, XCircle, RotateCcw, Clock, BarChart2, Copy, Download } from 'lucide-react';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

interface SuperadminBranchesOverviewActionButtonsProps {
  branch: SuperadminBranchRecord;
  onView: (b: SuperadminBranchRecord) => void;
  onEdit: (b: SuperadminBranchRecord) => void;
  onActivate: (id: string) => void;
  onSuspend: (b: SuperadminBranchRecord) => void;
  onCloseSafety: (b: SuperadminBranchRecord) => void;
  onRestore: (id: string) => void;
  onViewActivity: (b: SuperadminBranchRecord) => void;
  onViewReports: (b: SuperadminBranchRecord) => void;
  onDuplicate?: (b: SuperadminBranchRecord) => void;
}

export default function SuperadminBranchesOverviewActionButtons({
  branch,
  onView,
  onEdit,
  onActivate,
  onSuspend,
  onCloseSafety,
  onRestore,
  onViewActivity,
  onViewReports,
  onDuplicate,
}: SuperadminBranchesOverviewActionButtonsProps) {
  const isClosed = branch.status === 'closed';
  const isActive = branch.status === 'active';

  return (
    <div className="grid grid-cols-4 gap-2 w-[160px]">
      {/* 1. View Full Profile */}
      <button
        type="button"
        onClick={() => onView(branch)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-primary-subtle text-primary-text hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        title="View Full Branch Profile"
        aria-label={`View full profile for ${branch.name}`}
      >
        <Eye size={14} />
      </button>

      {/* 2. Edit Details */}
      {!isClosed && (
        <button
          type="button"
          onClick={() => onEdit(branch)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-success-bg text-success-text hover:bg-success-bg motion-safe:transition-colors shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
          title="Edit Branch Address & Details"
          aria-label={`Edit ${branch.name}`}
        >
          <Edit2 size={14} />
        </button>
      )}

      {/* 3. Lifecycle Status (Activate / Suspend) */}
      {!isClosed && (
        isActive ? (
          <button
            type="button"
            onClick={() => onSuspend(branch)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-danger-bg text-danger-text hover:bg-danger-bg motion-safe:transition-colors shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
            title="Temporarily Suspend Branch (Siblings Unaffected)"
            aria-label={`Suspend ${branch.name}`}
          >
            <ShieldAlert size={14} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onActivate(branch.id)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-success-bg text-success-text hover:bg-success-bg motion-safe:transition-colors shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
            title="Activate Branch"
            aria-label={`Activate ${branch.name}`}
          >
            <CheckCircle2 size={14} />
          </button>
        )
      )}

      {/* 4. Safe Close Branch (Pre-flight Outstanding Checks) */}
      {!isClosed && (
        <button
          type="button"
          onClick={() => onCloseSafety(branch)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-warning-bg text-warning-text hover:bg-warning-bg motion-safe:transition-colors shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
          title="Safe Close Branch (Pre-flight checks required)"
          aria-label={`Safe close ${branch.name}`}
        >
          <XCircle size={14} />
        </button>
      )}

      {/* 5. Restore (If closed/archived) */}
      {isClosed && (
        <button
          type="button"
          onClick={() => onRestore(branch.id)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-info-bg text-info-text hover:bg-info-bg motion-safe:transition-colors shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
          title="Restore Closed Branch"
          aria-label={`Restore ${branch.name}`}
        >
          <RotateCcw size={14} />
        </button>
      )}

      {/* 6. Branch Activity Logs */}
      <button
        type="button"
        onClick={() => onViewActivity(branch)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-purple-bg text-purple-text hover:opacity-90 motion-safe:transition-colors shadow-card motion-safe:active:scale-95 cursor-pointer shrink-0"
        title="View Branch Audit Trail"
        aria-label={`View audit trail for ${branch.name}`}
      >
        <Clock size={14} />
      </button>

      {/* 8. Analytics & Occupancy */}
      <button
        type="button"
        onClick={() => onViewReports(branch)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-info-bg text-info-text hover:bg-info-bg motion-safe:transition-colors shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        title="Branch Performance Reports"
        aria-label={`View performance reports for ${branch.name}`}
      >
        <BarChart2 size={14} />
      </button>

      {/* 9. Duplicate Branch Template */}
      {onDuplicate && (
        <button
          type="button"
          onClick={() => onDuplicate(branch)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
          title="Clone Branch Configuration"
          aria-label={`Duplicate ${branch.name}`}
        >
          <Copy size={14} />
        </button>
      )}

      {/* 10. Export Branch Data (Excel / ZIP) */}
      <Link
        href={`/superadmin/superadmin_data/data_export_management?scope=BRANCH&libraryId=${encodeURIComponent(branch.libraryId)}&branchId=${encodeURIComponent(branch.id)}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-info-bg text-info-text hover:opacity-85 motion-safe:transition-colors shadow-xs motion-safe:active:scale-95 cursor-pointer shrink-0"
        title="Export Branch Data (Excel / ZIP)"
        aria-label={`Export data as Excel for ${branch.name}`}
        data-testid={`superadmin-branches-branches-overview-export-data-${branch.id}`}
      >
        <Download size={14} />
      </Link>
    </div>
  );
}
