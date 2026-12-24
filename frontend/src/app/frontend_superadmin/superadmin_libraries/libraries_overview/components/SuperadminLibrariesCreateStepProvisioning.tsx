'use client';
// RESPONSIBILITY: Step D of Library Creation Wizard; shows real pre-create review, backend error retention, and live DB provisioning receipt with Branches Overview CTA.
// FLOW: SuperadminLibrariesCreateAccountModal -> SuperadminLibrariesCreateStepProvisioning -> real backend create + admin receipt
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, GitBranch, Layers, ShieldCheck } from 'lucide-react';
import type {
  LibraryMainAdminAccount,
  LibraryOrganizationDetails,
  LibraryPlanOption,
  LibraryPlanSelectionState,
  LibraryProvisioningResult,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

interface StepProvisioningProps {
  organization: LibraryOrganizationDetails;
  admin: LibraryMainAdminAccount;
  planSelection: LibraryPlanSelectionState;
  selectedPlan: LibraryPlanOption | null;
  provisioningResult: LibraryProvisioningResult | null;
  isExecuting: boolean;
  submitError: string | null;
  onExecuteProvisioning: () => void;
  onDone: () => void;
}

function fmtLimit(value: number | null | undefined): string {
  return value === null || value === undefined ? 'Unlimited' : String(value);
}

export default function SuperadminLibrariesCreateStepProvisioning({
  organization,
  admin,
  planSelection,
  selectedPlan,
  provisioningResult,
  isExecuting,
  submitError,
  onExecuteProvisioning,
  onDone,
}: StepProvisioningProps) {
  if (provisioningResult) {
    return (
      <div className="space-y-5 text-center py-4">
        <div className="inline-flex p-3 rounded-full bg-success-bg text-success-text border border-border">
          <CheckCircle2 size={18} strokeWidth={2} />
        </div>

        <div>
          <h3 className="text-lg font-extrabold text-text-primary">Library Created Successfully</h3>
          <p className="text-xs text-text-secondary mt-1">
            Real PostgreSQL record saved with auto-generated code and active plan subscription.
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-success-bg max-w-lg mx-auto text-start space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-secondary font-semibold">Generated Library Code:</span>
            <span
              data-testid="superadmin_libraries_overview-create-receipt-code"
              className="px-2.5 py-0.5 rounded-md font-mono font-extrabold bg-card text-success-text border border-border"
            >
              {provisioningResult.libraryCode}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-secondary font-semibold">Library Name:</span>
            <span className="font-bold text-text-primary">{provisioningResult.libraryName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-secondary font-semibold">Status:</span>
            <span className="font-mono font-bold text-text-primary">{provisioningResult.status}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-secondary font-semibold">Attached Plan:</span>
            <span className="font-bold text-text-primary">
              {provisioningResult.planName} ({provisioningResult.isTrial ? 'TRIAL' : provisioningResult.billingCycle})
            </span>
          </div>
          {provisioningResult.appliedPromoCode && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary font-semibold">Applied Promo:</span>
              <span className="font-mono font-bold text-success-text">{provisioningResult.appliedPromoCode}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
            <span className="text-text-secondary font-semibold">Main Admin:</span>
            <span className="font-semibold text-text-primary break-all">{provisioningResult.adminEmail}</span>
          </div>
          {provisioningResult.adminCreated ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary font-semibold">Admin Status / Username:</span>
              <span className="font-mono font-bold text-success-text">
                {provisioningResult.adminStatus}
                {provisioningResult.adminUsername ? ` · ${provisioningResult.adminUsername}` : ''}
              </span>
            </div>
          ) : (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-warning bg-warning-bg p-2.5 text-warning-text">
              <AlertTriangle size={18} strokeWidth={2} className="shrink-0" />
              <span>{provisioningResult.adminError ?? 'Library created, but Admin account could not be provisioned yet.'}</span>
            </div>
          )}
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/superadmin/superadmin_branches/branches_overview"
            onClick={onDone}
            data-testid="superadmin_libraries_overview-create-add-branch-link"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold motion-safe:transition-colors shadow-card min-h-11"
          >
            <GitBranch size={18} strokeWidth={2} />
            <span>Add First Branch in Branches Overview</span>
          </Link>
          <button
            type="button"
            onClick={onDone}
            className="px-5 py-2.5 rounded-xl border border-border bg-card hover:bg-surface-hover text-text-primary text-xs font-bold motion-safe:transition-colors cursor-pointer min-h-11"
          >
            Done & View in Directory
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-border">
        <Layers size={18} strokeWidth={2} className="text-warning-text" />
        <h3 className="text-sm font-bold text-text-primary">Section D: Review & Create Library Account</h3>
      </div>

      {submitError && (
        <div role="alert" className="rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger-text">
          {submitError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl border border-border bg-surface space-y-1.5 text-xs">
          <span className="font-bold uppercase tracking-wider text-primary-text block">Organization</span>
          <p className="text-sm font-bold text-text-primary truncate">{organization.libraryName || 'Unnamed'}</p>
          <p className="text-text-secondary">Code: <strong className="text-primary-text font-mono">Auto-generated</strong></p>
          <p className="text-text-secondary">City: {organization.city || '—'}</p>
          <p className="text-text-secondary">Status: <strong className="text-text-primary">{organization.status}</strong></p>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-surface space-y-1.5 text-xs">
          <span className="font-bold uppercase tracking-wider text-purple-text block">Main Admin</span>
          <p className="text-sm font-bold text-text-primary truncate">{admin.adminName || 'Unnamed'}</p>
          <p className="text-text-secondary truncate">Email: {admin.adminEmail}</p>
          <p className="text-text-secondary">Username: <strong className="text-purple-text">Auto-derived</strong></p>
          <p className="text-success-text font-semibold">Status: Active (Reset on 1st login)</p>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-surface space-y-1.5 text-xs">
          <span className="font-bold uppercase tracking-wider text-info-text block">Selected Plan</span>
          <p className="text-sm font-bold text-text-primary truncate">{selectedPlan?.name ?? 'None selected'}</p>
          <p className="text-text-secondary">
            Mode: <strong className="text-text-primary">{planSelection.isTrial ? 'FREE TRIAL' : planSelection.billingCycle}</strong>
          </p>
          <p className="text-text-secondary">
            Branches: <strong className="text-text-primary">{fmtLimit(selectedPlan?.branchLimit)}</strong> · Seats: <strong className="text-text-primary">{fmtLimit(selectedPlan?.seatLimit)}</strong> · Lockers: <strong className="text-text-primary">{fmtLimit(selectedPlan?.lockerLimit)}</strong>
          </p>
          {!planSelection.isTrial && planSelection.appliedPromoCode && (
            <p className="text-success-text font-semibold">
              Promo: <span className="font-mono">{planSelection.appliedPromoCode}</span>
            </p>
          )}
        </div>
      </div>

      <div className="p-4 rounded-xl border border-border bg-surface text-xs text-text-secondary space-y-1">
        <p className="font-bold text-text-primary">What will happen atomically in PostgreSQL:</p>
        <ul className="list-disc ps-5 space-y-0.5">
          <li>Creates the library with a unique backend-generated <code className="font-mono text-text-primary">LIB-CITY-XXXX</code> code.</li>
          <li>Saves all organization details and sets initial status to <strong>{organization.status.toUpperCase()}</strong>.</li>
          <li>Attaches the live <strong>{selectedPlan?.name ?? 'selected'}</strong> subscription so Admin/Manager modules activate immediately.</li>
          <li>Provisions the Main Admin account as <strong>Active</strong> with auto-derived username.</li>
        </ul>
      </div>

      <div className="pt-2 text-center">
        <button
          type="button"
          disabled={isExecuting}
          onClick={onExecuteProvisioning}
          data-testid="superadmin_libraries_overview-create-submit-btn"
          className="w-full sm:w-auto min-w-64 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-card motion-safe:transition-colors cursor-pointer disabled:opacity-50 min-h-11"
        >
          {isExecuting ? (
            <span>Creating Library & Subscription...</span>
          ) : (
            <>
              <ShieldCheck size={18} strokeWidth={2} />
              <span>Confirm & Create Library Account</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
