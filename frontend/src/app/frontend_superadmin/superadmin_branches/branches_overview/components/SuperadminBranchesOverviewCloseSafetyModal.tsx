'use client';
// RESPONSIBILITY: Enforce administrative safety checks and SuperAdmin software decommissioning rules before closing/archiving a branch.
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Users, IndianRupee, Wallet, X, XCircle, CheckCircle2, ShieldCheck, UserX, Database, Layers } from 'lucide-react';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface SuperadminBranchesOverviewCloseSafetyModalProps {
  branch: SuperadminBranchRecord;
  onClose: () => void;
  onConfirmClose: (id: string, notes: string, forceOverride?: boolean) => Promise<{ success: boolean; error?: string }> | { success: boolean; error?: string };
}

export default function SuperadminBranchesOverviewCloseSafetyModal({
  branch,
  onClose,
  onConfirmClose,
}: SuperadminBranchesOverviewCloseSafetyModalProps) {
  const [mounted, setMounted] = useState(false);
  const [closingNotes, setClosingNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSuperadminOverride, setIsSuperadminOverride] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useModalScrollLock(Boolean(mounted));

  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mounted, isSubmitting, onClose]);

  const activeMembers = Number(branch.activeMembers ?? 0);
  const memberDues = Number(branch.memberDues ?? 0);
  const hasMemberDues = memberDues > 0;
  const hasBlocker = hasMemberDues;
  const canSubmit = !hasBlocker || isSuperadminOverride;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (hasBlocker && !isSuperadminOverride) {
      setErrorMsg('Cannot proceed with closure while unresolved liabilities exist.');
      return;
    }
    const trimmedNotes = closingNotes.trim();
    if (trimmedNotes.length < 5) {
      setErrorMsg('Please enter a mandatory archival reason (at least 5 characters).');
      return;
    }
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const res = isSuperadminOverride
        ? await onConfirmClose(branch.id, trimmedNotes, true)
        : await onConfirmClose(branch.id, trimmedNotes);
      if (!res.success) {
        setErrorMsg(res.error || 'Closure failed');
      } else {
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!mounted) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 md:p-6 overflow-hidden motion-safe:animate-in fade-in motion-safe:duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary flex flex-col motion-safe:animate-in zoom-in-95 motion-safe:duration-200 ease-out"
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-branch-close-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close branch closure dialog"
          className="absolute top-4 right-4 text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
        >
          <X size={18} strokeWidth={2} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2.5 rounded-xl bg-danger-bg border border-border text-danger-text">
            <XCircle size={22} />
          </div>
          <div>
            <h2 id="superadmin-branch-close-title" className="text-lg font-bold text-text-primary">Pre-Flight Branch Closure Check</h2>
            <p className="text-xs text-text-secondary">Policy verification for {branch.name} ({branch.code})</p>
          </div>
        </div>

        <div className="my-4 space-y-4 max-h-[70vh] overflow-y-auto pr-1 text-xs">
          {/* Software, Admin & Manager Governance Summary */}
          <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2">
            <div className="flex items-center gap-2 text-text-primary font-bold">
              <ShieldCheck size={16} className="text-text-primary" />
              <span>SuperAdmin Software Governance Scope</span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              SuperAdmin controls <strong>software licenses, admin quota allocation, and branch manager credentials</strong>.
              Internal student fee collection and physical asset custody remain operational duties managed by the Library Admin.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
              <div className="p-2 rounded-lg bg-card border border-border flex items-center gap-1.5 text-text-secondary">
                <UserX size={13} className="text-warning-text" />
                <span>Manager Login Revoked</span>
              </div>
              <div className="p-2 rounded-lg bg-card border border-border flex items-center gap-1.5 text-text-secondary">
                <Layers size={13} className="text-success-text" />
                <span>1 Plan Slot Released</span>
              </div>
              <div className="p-2 rounded-lg bg-card border border-border flex items-center gap-1.5 text-text-secondary">
                <Database size={13} className="text-info-text" />
                <span>100% Records Retained</span>
              </div>
            </div>
          </div>

          {/* Condition Checklist Cards */}
          <div className="space-y-2.5">
            {/* 1. Active Student Enrollments Check */}
            <div className="p-3 rounded-xl border border-border bg-card flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Users size={16} className="text-text-primary" />
                <div>
                  <p className="text-xs font-semibold text-text-primary">Active Student Enrollments</p>
                  <p className="text-xs text-text-secondary">Student accounts will be archived; seat plans soft-closed</p>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary-text border border-border">
                {activeMembers} enrolled
              </span>
            </div>

            {/* 2. Member Dues Check */}
            <div className={`p-3 rounded-xl border flex items-center justify-between ${
              hasMemberDues ? 'border-border bg-danger-bg' : 'border-border bg-success-bg'
            }`}>
              <div className="flex items-center gap-2.5">
                <IndianRupee size={16} className={hasMemberDues ? 'text-danger-text' : 'text-success-text'} />
                <div>
                  <p className="text-xs font-semibold text-text-primary">Unpaid Member Dues</p>
                  <p className="text-xs text-text-secondary">All fees must be collected or formally waived by library admin</p>
                </div>
              </div>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                hasMemberDues ? 'bg-danger-bg text-danger-text' : 'bg-success-bg text-success-text'
              }`}>
                ₹{memberDues.toLocaleString('en-IN')}
              </span>
            </div>

            {/* 3. Financial Cash Register */}
            <div className="p-3 rounded-xl border border-border bg-card flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Wallet size={16} className="text-text-primary" />
                <div>
                  <p className="text-xs font-semibold text-text-primary">Branch Petty Cash Balance</p>
                  <p className="text-xs text-text-secondary">Tracked inside Library Admin accounting</p>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-surface text-text-secondary border border-border">
                {branch.cashBalance > 0 ? `₹${Number(branch.cashBalance).toLocaleString('en-IN')}` : 'Managed by Admin'}
              </span>
            </div>
          </div>

          {/* Blocker Warning or Clean Pre-Flight */}
          {hasBlocker ? (
            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-border bg-danger-bg flex items-start gap-2.5 text-xs text-danger-text" role="alert">
                <AlertTriangle size={16} className="text-danger-text shrink-0 mt-0.5" />
                <p>
                  <strong>Closure Blocked:</strong> Clear pending member dues (₹{memberDues.toLocaleString('en-IN')}) before standard closing.
                </p>
              </div>

              {/* SuperAdmin Software Decommissioning Override */}
              <div className="p-3 rounded-xl border border-border bg-success-bg space-y-2">
                <label htmlFor="superadmin-branch-close-override" className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-success-text">
                  <input
                    id="superadmin-branch-close-override"
                    name="superadminCloseOverride"
                    type="checkbox"
                    checked={isSuperadminOverride}
                    onChange={(e) => { setIsSuperadminOverride(e.target.checked); if (errorMsg) setErrorMsg(''); }}
                    className="mt-0.5 rounded border-border text-success-text focus:ring-focus-ring cursor-pointer"
                  />
                  <span>
                    SuperAdmin Software Override: Decommission branch software instance & manager credentials now (Student fee collection remains assigned to the Library Admin).
                  </span>
                </label>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-border bg-success-bg flex items-start gap-2.5 text-xs text-success-text">
              <CheckCircle2 size={16} className="text-success-text shrink-0 mt-0.5" />
              <p>
                <strong>Clean Pre-Flight:</strong> Zero liabilities found. Branch will be <strong>soft-archived</strong> (no data hard-deleted). You can restore it anytime per retention policy.
              </p>
            </div>
          )}

          {/* Archival Notes Input */}
          <div className="space-y-1.5 pt-2">
            <label htmlFor="superadmin-branch-close-notes" className="block text-text-secondary font-semibold">
              Mandatory Archival Reason / Closure Justification:
            </label>
            <textarea
              id="superadmin-branch-close-notes"
              name="closureNotes"
              maxLength={1000}
              value={closingNotes}
              onChange={(e) => { setClosingNotes(e.target.value); if (errorMsg) setErrorMsg(''); }}
              placeholder="e.g. Lease expired, operations merged into central hub, management decision..."
              aria-invalid={Boolean(errorMsg) && closingNotes.trim().length < 5}
              className="w-full h-20 p-2.5 rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary text-xs focus:outline-none focus:border-danger"
              required
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-danger-text font-semibold bg-danger-bg p-2.5 rounded-lg border border-border" role="alert">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="min-h-11 px-4 py-2 rounded-xl border border-border hover:bg-surface-hover text-text-secondary font-semibold text-xs motion-safe:transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit || isSubmitting}
            className={`min-h-11 px-5 py-2 rounded-xl text-xs font-bold motion-safe:transition-all ${
              canSubmit && !isSubmitting
                ? 'bg-danger hover:opacity-90 text-on-danger shadow-sm cursor-pointer'
                : 'bg-surface text-text-disabled cursor-not-allowed'
            }`}
          >
            {isSubmitting ? 'Closing...' : 'Confirm Soft-Close & Archive'}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
