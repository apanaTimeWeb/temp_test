'use client';
// RESPONSIBILITY: Display modal dialog to temporarily suspend a branch without affecting sibling branches.
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldAlert, X } from 'lucide-react';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface SuperadminBranchesOverviewSuspendModalProps {
  branch: SuperadminBranchRecord;
  onClose: () => void;
  onConfirm: (
    branchId: string,
    reason: string,
  ) => Promise<{ success: boolean; error?: string }> | { success: boolean; error?: string } | void;
}

export default function SuperadminBranchesOverviewSuspendModal({
  branch,
  onClose,
  onConfirm,
}: SuperadminBranchesOverviewSuspendModalProps) {
  const [mounted, setMounted] = useState(false);
  const [reason, setReason] = useState('Compliance review pending');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => { setMounted(true); }, []);
  useModalScrollLock(mounted);

  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mounted, isSubmitting, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!reason.trim()) {
      setError('Please provide a reason for suspension.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      const result = await onConfirm(branch.id, reason.trim());
      if (result && !result.success) {
        setError(result.error || 'Failed to suspend branch. Please try again.');
        return;
      }
      onClose();
    } catch {
      setError('Failed to suspend branch. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="suspend-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm motion-safe:animate-fade-in"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !isSubmitting) onClose(); }}
    >
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-danger-bg text-danger-text border border-border">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h3 id="suspend-modal-title" className="text-base font-bold text-text-primary">
                Temporarily Suspend Branch
              </h3>
              <p className="text-xs text-text-secondary">{branch.name} ({branch.code})</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close suspend branch dialog"
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="rounded-xl border border-border bg-danger-bg p-3 text-xs text-danger-text">
          <strong>Isolated Suspension Rule:</strong> Suspending this branch blocks its members and manager access, but all other sibling branches under <em>{branch.libraryName}</em> will remain active.
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="suspend-branch-reason" className="block text-xs font-semibold text-text-secondary mb-1.5">
              Reason for Suspension *
            </label>
            <textarea
              id="suspend-branch-reason"
              name="suspendBranchReason"
              maxLength={1000}
              required
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError('');
              }}
              placeholder="e.g. Audit inquiry, unpaid dues, inspection pending..."
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-danger focus:outline-none"
            />
            {error && <p className="text-xs text-danger-text mt-1" role="alert">{error}</p>}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 px-4 py-2 rounded-xl bg-danger hover:opacity-90 text-on-danger text-xs font-bold shadow-card motion-safe:transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Suspending...' : 'Confirm Suspension'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
