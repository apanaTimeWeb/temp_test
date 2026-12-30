// components/SuperadminDataBackupOperationsFullBackupModal.tsx
// RESPONSIBILITY: RHF v7 + Zod modal for executing an on-demand full platform disaster recovery backup. Closes on success, Escape, or backdrop click.
'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, Play, Loader2, Server } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import {
  SuperadminFullPlatformBackupRequestSchema,
  type SuperadminFullPlatformBackupFormValues,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/schemas/superadmin_data_backup_operations.schemas';

import type { SuperadminBackupLibraryOption } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/types/superadmin_data_backup_operations.types';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminDataBackupOperationsFullBackupModalProps {
  isOpen: boolean;
  libraries?: readonly SuperadminBackupLibraryOption[];
  onClose: () => void;
  onSubmit: (values: SuperadminFullPlatformBackupFormValues) => void;
  isSubmitting: boolean;
}

export function SuperadminDataBackupOperationsFullBackupModal({
  isOpen,
  libraries = [],
  onClose,
  onSubmit,
  isSubmitting,
}: SuperadminDataBackupOperationsFullBackupModalProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  useModalScrollLock(isOpen);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm<SuperadminFullPlatformBackupFormValues>({
    resolver: zodResolver(SuperadminFullPlatformBackupRequestSchema),
    defaultValues: {
      snapshotLabel: '',
      scope: 'FULL_PLATFORM',
      libraryId: '',
      dualCloudSync: false,
      includeAuditLogs: true,
      reason: '',
    },
  });

  const handleModalClose = useCallback(() => {
    reset();
    onClose();
  }, [onClose, reset]);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !isSubmitting) {
        e.preventDefault();
        handleModalClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus();
    };
  }, [handleModalClose, isOpen, isSubmitting]);

  if (!isOpen) return null;

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="full-backup-modal-title"
      data-testid="data_backup-full-backup-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) handleModalClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-overlay shadow-dialog motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-200">
        <div className="flex items-center justify-between p-4 border-b border-border bg-surface">
          <div className="flex items-center gap-2 text-text-primary font-bold text-sm">
            <span className="p-1.5 rounded-lg bg-primary-subtle text-primary-text">
              <Server size={16} aria-hidden="true" />
            </span>
            <span id="full-backup-modal-title">Trigger Full Platform Backup</span>
          </div>
          <button
            type="button"
            onClick={handleModalClose}
            disabled={isSubmitting}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4 text-xs">
          <div>
            <label htmlFor="full-backup-snapshot-label" className="block font-semibold text-text-secondary mb-1">Snapshot Label</label>
            <input
              id="full-backup-snapshot-label"
              maxLength={64}
              type="text"
              placeholder="e.g. pre-migration-snapshot"
              {...register('snapshotLabel')}
              className="min-h-11 w-full px-3 py-2 rounded-lg bg-input border border-border text-text-primary font-mono text-xs focus:outline-none focus:border-border-focus"
            />
            {errors.snapshotLabel && (
              <span className="text-danger-text text-xs mt-1 block" role="alert">{errors.snapshotLabel.message}</span>
            )}
          </div>

          <div>
            <label htmlFor="full-backup-scope" className="block font-semibold text-text-secondary mb-1">Backup Scope</label>
            <select
              id="full-backup-scope"
              {...register('scope')}
              className="min-h-11 w-full px-3 py-2 rounded-lg bg-input border border-border text-text-primary focus:outline-none focus:border-border-focus text-xs"
            >
              <option value="FULL_PLATFORM">Full Platform (Database + WAL Logs + Documents)</option>
              <option value="TENANT_DATABASES">All Tenant Databases Only</option>
              <option value="TENANT_SNAPSHOT">Single Tenant Snapshot</option>
              <option value="BINARY_BLOBS">Binary Document Storage Only</option>
            </select>
          </div>

          {watch('scope') === 'TENANT_SNAPSHOT' && (
            <div>
              <label htmlFor="full-backup-library-id" className="block font-semibold text-text-secondary mb-1">Target Library</label>
              <select
                id="full-backup-library-id"
                {...register('libraryId')}
                className="min-h-11 w-full px-3 py-2 rounded-lg bg-input border border-border text-text-primary focus:outline-none focus:border-border-focus text-xs"
              >
                <option value="">Select a library...</option>
                {libraries.map((lib) => (
                  <option key={lib.id} value={lib.id}>{lib.name}{lib.code ? ` (${lib.code})` : ''}</option>
                ))}
              </select>
              {errors.libraryId && (
                <span className="text-danger-text text-xs mt-1 block" role="alert">{errors.libraryId.message}</span>
              )}
            </div>
          )}

          <div className="space-y-2 p-3 rounded-lg bg-surface border border-border">
            <div className="flex items-center justify-between gap-2">
              <div>
                <label htmlFor="full-backup-dual-cloud-sync" className="font-semibold text-text-primary block cursor-pointer">Dual-Cloud Replication Sync</label>
                <div className="text-xs text-text-secondary">AWS S3 (us-east-1) + Cloudflare R2 (eu-central) — local pg_dump engine writes to LOCAL_DISK only</div>
              </div>
              <input id="full-backup-dual-cloud-sync" type="checkbox" aria-label="Dual-Cloud Replication Sync" {...register('dualCloudSync')} className="w-5 h-5 rounded shrink-0" />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
              <div>
                <label htmlFor="full-backup-include-audit-logs" className="font-semibold text-text-primary block cursor-pointer">Include Full Audit Logs Trail</label>
                <div className="text-xs text-text-secondary">Appends system session logs & security trails</div>
              </div>
              <input id="full-backup-include-audit-logs" type="checkbox" aria-label="Include Full Audit Logs Trail" {...register('includeAuditLogs')} className="w-5 h-5 rounded shrink-0" />
            </div>
          </div>

          <div>
            <label htmlFor="full-backup-reason" className="block font-semibold text-text-secondary mb-1">Audit Reason / Justification</label>
            <textarea
              id="full-backup-reason"
              maxLength={1000}
              rows={2}
              {...register('reason')}
              className="w-full px-3 py-2 rounded-lg bg-input border border-border text-text-primary focus:outline-none focus:border-border-focus text-xs"
              placeholder="State reason for initiating this full platform backup"
            />
            {errors.reason && <span className="text-danger-text text-xs mt-1 block" role="alert">{errors.reason.message}</span>}
          </div>

          <div className="pt-3 border-t border-border flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
            <button
              type="button"
              onClick={handleModalClose}
              disabled={isSubmitting}
              className="min-h-11 px-3.5 py-2 rounded-lg font-semibold text-text-secondary hover:bg-surface-hover border border-border motion-safe:transition-colors motion-safe:active:scale-[0.98] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-lg font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-colors motion-safe:active:scale-[0.98] disabled:opacity-50 min-w-36 justify-center cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" />
                  <span>Initiating...</span>
                </>
              ) : (
                <>
                  <Play size={13} aria-hidden="true" />
                  <span>Start Full Backup</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
}
