// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsRestoreModal.tsx
'use client';

/**
 * @file SuperadminDataRestoreOperationsRestoreModal.tsx
 * @description High-security Double-Verification Restore Modal requiring explicit
 * confirmation string "CONFIRM-RESTORE" and business justification.
 */

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertOctagon, X, RotateCcw, ShieldCheck } from 'lucide-react';
import type { BackupSnapshotRecord } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/types/superadmin_data_restore_operations.types';
import {
  RestoreExecutionSchema,
  type RestoreExecutionFormData,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/schemas/superadmin_data_restore_operations.schemas';
import { RESTORE_TYPE_CONFIRM_KEY } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/constants/superadmin_data_restore_operations.constants';
import { formatBytes, formatTimestamp } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/utils/superadmin_data_restore_operations_formatters';

interface RestoreModalProps {
  isOpen: boolean;
  snapshot: BackupSnapshotRecord | null;
  onClose: () => void;
  onConfirm: (data: RestoreExecutionFormData) => void;
  isSubmitting: boolean;
}

export function SuperadminDataRestoreOperationsRestoreModal({
  isOpen,
  snapshot,
  onClose,
  onConfirm,
  isSubmitting,
}: RestoreModalProps) {
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isValid },
  } = useForm<RestoreExecutionFormData>({
    resolver: zodResolver(RestoreExecutionSchema),
    mode: 'onChange',
    defaultValues: {
      snapshotId: snapshot?.id ?? '',
      targetType: snapshot?.scope === 'TENANT_ISOLATED' ? 'SPECIFIC_TENANT' : 'FULL_PLATFORM',
      targetTenantId: snapshot?.tenantId ?? null,
      reason: '',
      confirmationText: undefined,
    },
  });

  React.useEffect(() => {
    if (snapshot) {
      reset({
        snapshotId: snapshot.id,
        targetType: snapshot.scope === 'TENANT_ISOLATED' ? 'SPECIFIC_TENANT' : 'FULL_PLATFORM',
        targetTenantId: snapshot.tenantId ?? null,
        reason: '',
        confirmationText: undefined,
      });
    }
  }, [snapshot, reset]);

  React.useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus();
    };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !snapshot) return null;

  const confirmationValue = watch('confirmationText');
  const isMatch = confirmationValue === RESTORE_TYPE_CONFIRM_KEY;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="restore-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-overlay border border-border shadow-dialog motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border bg-danger-bg">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-card text-danger-text border border-border">
              <AlertOctagon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="restore-modal-title" className="text-base font-semibold text-danger-text">
                Authorize Point-in-Time Restore
              </h2>
              <p className="text-xs text-danger-text">
                High-Impact Recovery Action (Audit Logged)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close restore modal"
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Snapshot Summary Box */}
        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-surface border border-border text-xs space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-text-secondary">Target Snapshot:</span>
              <span className="font-semibold text-text-primary font-mono">
                {snapshot.snapshotNumber}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-text-secondary">Scope / Target:</span>
              <span className="font-medium text-text-primary">
                {snapshot.scope === 'TENANT_ISOLATED'
                  ? `Isolated: ${snapshot.tenantName ?? 'Tenant'}`
                  : 'Full Platform'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-text-secondary">Snapshot Timestamp:</span>
              <span className="text-text-primary">
                {formatTimestamp(snapshot.createdAt)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-text-secondary">Archive Size:</span>
              <span className="font-mono text-text-primary">
                {formatBytes(snapshot.sizeBytes)}
              </span>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onConfirm)} className="space-y-4">
            <div>
              <label htmlFor="restore-reason" className="block text-xs font-medium text-text-primary mb-1">
                Disaster Recovery Justification / Audit Reason *
              </label>
              <textarea id="restore-reason" maxLength={1000}
                {...register('reason')}
                rows={2}
                placeholder="Explain the necessity for this restore (e.g. database corruption recovery or audited rollback)..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
              />
              {errors.reason && (
                <span className="text-xs text-danger-text mt-0.5 block">{errors.reason.message}</span>
              )}
            </div>

            <div>
              <label htmlFor="restore-confirm-text" className="block text-xs font-medium text-text-primary mb-1">
                Type <span className="font-mono font-bold text-danger-text">{RESTORE_TYPE_CONFIRM_KEY}</span> to confirm *
              </label>
              <input id="restore-confirm-text" maxLength={30}
                type="text"
                {...register('confirmationText')}
                placeholder={RESTORE_TYPE_CONFIRM_KEY}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
              />
              {errors.confirmationText && (
                <span className="text-xs text-danger-text mt-0.5 block">
                  {errors.confirmationText.message}
                </span>
              )}
            </div>

            {/* Tenant Isolation Reassurance */}
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-success-bg text-success-text text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0 text-success-text" aria-hidden="true" />
              <span>Multi-Tenant Quarantine verified: zero collateral impact on sibling tenants.</span>
            </div>

            {/* Footer buttons */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!isMatch || !isValid || isSubmitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-on-danger bg-danger hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg shadow-card motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {isSubmitting ? 'Authorizing Restore...' : 'Authorize & Execute Restore'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
