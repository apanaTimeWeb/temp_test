'use client';
/** Responsibility: Step D of Library Creation Wizard; executes multi-tenant workspace provisioning, generates secure admin invitation link, and records audit trail. */
import { useEffect, useRef, useState } from 'react';
import {CheckCircle2, Copy, Check, ShieldCheck, Building, KeyRound, ExternalLink, Layers} from 'lucide-react';
import type {
  LibraryOrganizationDetails,
  LibraryMainAdminAccount,
  LibraryBranchCreationItem,
  LibraryProvisioningResult,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

interface StepProvisioningProps {
  organization: LibraryOrganizationDetails;
  admin: LibraryMainAdminAccount;
  branches: LibraryBranchCreationItem[];
  provisioningResult: LibraryProvisioningResult | null;
  isExecuting: boolean;
  onExecuteProvisioning: () => void;
  onDone: () => void;
}

export default function SuperadminLibrariesCreateStepProvisioning({
  organization,
  admin,
  branches,
  provisioningResult,
  isExecuting,
  onExecuteProvisioning,
  onDone,
}: StepProvisioningProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyLink = () => {
    if (!provisioningResult?.invitationUrl) return;
    navigator.clipboard.writeText(provisioningResult.invitationUrl);
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopied(false);
    }, 2000);
  };

  // If already provisioned, render Success Screen
  if (provisioningResult) {
    return (
      <div className="space-y-5 text-center py-4">
        <div className="inline-flex p-3 rounded-full bg-success-bg text-success-text border border-border motion-safe:animate-bounce">
          <CheckCircle2 size={36} />
        </div>

        <div>
          <h3 className="text-lg font-extrabold text-text-primary">Library Workspace Provisioned Successfully!</h3>
          <p className="text-xs text-text-secondary mt-1">
            Tenant workspace created on unified multi-tenant architecture with separate data isolation.
          </p>
        </div>

        {/* Tenant ID and Invitation Link Card */}
        <div className="p-4 rounded-2xl border border-border bg-success-bg max-w-lg mx-auto text-left space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-text-secondary">Generated Tenant ID:</span>
            <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-extrabold bg-card text-success-text border border-border">
              {provisioningResult.tenantId}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
            <span>Admin Email:</span>
            <span className="font-semibold text-text-primary break-all">{provisioningResult.adminEmail}</span>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
            <span>Branches Provisioned:</span>
            <span className="font-semibold text-success-text">{provisioningResult.branchesCreatedCount} Branch(es)</span>
          </div>

          <div className="pt-2 border-t border-border">
            <label className="block text-xs font-bold text-text-secondary mb-1">
              One-Time Admin Onboarding & MFA Invitation Link:
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input maxLength={100}
                type="text"
                readOnly
                value={provisioningResult.invitationUrl}
                className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs font-mono text-success-text select-all"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-success text-on-primary text-xs font-bold motion-safe:transition-all shrink-0 cursor-pointer hover:opacity-90"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>
            <p className="text-xs text-text-secondary mt-1">
              Share this secure invitation with the Admin. They will set their password and complete MFA.
            </p>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onDone}
            className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold motion-safe:transition-all cursor-pointer shadow-card"
          >
            Done & View in Library Directory
          </button>
        </div>
      </div>
    );
  }

  // Pre-provisioning Review
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-border">
        <Layers size={18} className="text-warning-text" />
        <h3 className="text-sm font-bold text-text-primary">Section D: Review & Account Provisioning</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Org Summary */}
        <div className="p-3.5 rounded-xl border border-border bg-surface space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-primary-text block">Organization</span>
          <p className="text-sm font-bold text-text-primary truncate">{organization.libraryName || 'Unnamed'}</p>
          <p className="text-xs text-text-secondary">Code: <strong className="text-primary-text font-mono">{organization.libraryCode}</strong></p>
          <p className="text-xs text-text-secondary">Owner: {organization.ownerName}</p>
          <p className="text-xs text-text-secondary">City: {organization.city || 'India'}</p>
        </div>

        {/* Admin Summary */}
        <div className="p-3.5 rounded-xl border border-border bg-surface space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-text block">Main Admin</span>
          <p className="text-sm font-bold text-text-primary truncate">{admin.adminName || 'Unnamed'}</p>
          <p className="text-xs text-text-secondary truncate">Email: {admin.adminEmail}</p>
          <p className="text-xs text-text-secondary">Login ID: <strong className="text-purple-text font-mono">{admin.loginId}</strong></p>
          <p className="text-xs text-success-text font-medium">MFA: {admin.mfaEnforced ? 'Mandatory' : 'Optional'}</p>
        </div>

        {/* Branches Summary */}
        <div className="p-3.5 rounded-xl border border-border bg-surface space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-info-text block">Branches</span>
          <p className="text-sm font-bold text-text-primary">{branches.length} Branch(es) Configured</p>
          <div className="space-y-0.5 text-xs text-text-secondary">
            {branches.map((b, i) => (
              <p key={b.id || i} className="truncate">
                • {b.branchName} ({b.capacitySeats} seats)
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-Tenant Automated Pipeline Notice */}
      <div className="p-4 rounded-xl border border-border bg-warning-bg space-y-2">
        <div className="flex items-center gap-2 text-warning-text font-bold text-xs">
          <CheckCircle2 size={15} className="text-success-text" />
          <span>Automated Workspace Provisioning Workflow</span>
        </div>
        <p className="text-xs text-text-primary leading-relaxed">
          Clicking <strong>Confirm & Provision Account</strong> will automatically:
        </p>
        <ul className="text-xs text-text-secondary space-y-1 list-disc pl-5">
          <li>Create the unique Library Tenant ID in the multi-tenant architecture.</li>
          <li>Assign the Admin user with full workspace authority.</li>
          <li>Register all {branches.length} branch records with their selected module entitlements.</li>
          <li>Generate a zero-knowledge, single-use invitation link for the Admin.</li>
          <li>Record an immutable SuperAdmin audit log entry.</li>
        </ul>
      </div>

      <div className="pt-2 text-center">
        <button
          type="button"
          disabled={isExecuting}
          onClick={onExecuteProvisioning}
          className="w-full sm:w-auto min-w-[260px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-card motion-safe:transition-all hover:scale-[1.01] active:scale-95 cursor-pointer disabled:opacity-50"
        >
          {isExecuting ? (
            <span>Provisioning Workspace Architecture...</span>
          ) : (
            <>
              <ShieldCheck size={18} />
              <span>Confirm & Provision Library Account</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
