// components/SuperadminDataOverviewQuickBackupModal.tsx
// RESPONSIBILITY: Renders the RHF v7 + Zod modal for triggering instant recovery snapshots. Closes on success.
'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, ShieldAlert, Play, Loader2 } from 'lucide-react';
import {
  SuperadminDataQuickBackupPayloadSchema,
  type SuperadminDataQuickBackupPayload,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/schemas/superadmin_data_overview.schemas';

interface SuperadminDataOverviewQuickBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: SuperadminDataQuickBackupPayload) => void;
  isSubmitting: boolean;
}

export function SuperadminDataOverviewQuickBackupModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
}: SuperadminDataOverviewQuickBackupModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<SuperadminDataQuickBackupPayload>({
    resolver: zodResolver(SuperadminDataQuickBackupPayloadSchema),
    defaultValues: {
      snapshotName: `instant-snap-${new Date().toISOString().slice(0, 10)}`,
      backupType: 'FULL_PLATFORM',
      encryptionMode: 'AES_256_GCM',
      dualRegionSync: true,
      reason: 'Manual pre-deployment disaster recovery baseline',
    },
  });

  if (!isOpen) return null;

  const handleFormSubmit = (data: SuperadminDataQuickBackupPayload) => {
    onSubmit(data);
  };

  const handleModalClose = () => {
    reset();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-backup-title"
      data-testid="data_overview-quick-backup-modal"
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-overlay shadow-dialog overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-200">
        {/* ── Modal Header ── */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-surface">
          <div className="flex items-center gap-2 text-text-primary font-bold text-sm">
            <span className="p-1.5 rounded-lg bg-purple-bg text-purple-text">
              <ShieldAlert size={16} />
            </span>
            <span id="quick-backup-title">Trigger Immediate Disaster Recovery Snapshot</span>
          </div>
          <button
            type="button"
            onClick={handleModalClose}
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* ── Modal Form ── */}
        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-text-primary mb-1">Snapshot Identifier</label>
            <input maxLength={100}
              type="text"
              {...register('snapshotName')}
              className="w-full px-3 py-2 rounded-lg bg-input border border-border text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring font-mono text-xs"
              placeholder="e.g. manual-prod-snap-2026"
            />
            {errors.snapshotName && (
              <span className="text-danger-text text-xs mt-1 block">{errors.snapshotName.message}</span>
            )}
          </div>

          <div>
            <label className="block font-semibold text-text-primary mb-1">Backup Scope</label>
            <select
              {...register('backupType')}
              className="w-full px-3 py-2 rounded-lg bg-input border border-border text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring text-xs"
            >
              <option value="FULL_PLATFORM">Full Platform (Database + Storage + WAL Logs)</option>
              <option value="TENANT_DATABASE_ONLY">Tenant Database Only (PostgreSQL Schema & Data)</option>
              <option value="BLOB_STORAGE_ONLY">Binary Blob Storage Only (PDFs, Images, Documents)</option>
            </select>
          </div>

          <div className="p-3 rounded-lg bg-surface border border-border flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-text-primary">Dual-Region Cross Cloud Replication</div>
              <div className="text-xs text-text-secondary">AWS us-east-1 + Cloudflare R2 eu-central</div>
            </div>
            <input
              type="checkbox"
              {...register('dualRegionSync')}
              aria-label="Enable dual-region cross cloud replication"
              className="w-4 h-4 rounded text-primary-text focus:ring-focus-ring shrink-0"
            />
          </div>

          <div>
            <label className="block font-semibold text-text-primary mb-1">Audit Reason / Change Memo</label>
            <textarea maxLength={1000}
              rows={2}
              {...register('reason')}
              className="w-full px-3 py-2 rounded-lg bg-input border border-border text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring text-xs"
              placeholder="Reason for triggering on-demand snapshot"
            />
            {errors.reason && (
              <span className="text-danger-text text-xs mt-1 block">{errors.reason.message}</span>
            )}
          </div>

          <div className="text-xs text-text-secondary">
            Encryption: <span className="text-purple-text font-mono">AES-256-GCM Hardware-Accelerated</span>. RPO drift resets to zero on completion.
          </div>

          {/* ── Actions ── */}
          <div className="pt-3 border-t border-border flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
            <button
              type="button"
              onClick={handleModalClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-3.5 py-2 rounded-lg font-semibold text-text-primary bg-surface hover:bg-surface-hover border border-border motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-colors disabled:opacity-50 min-w-32 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="motion-safe:animate-spin" />
                  <span>Executing...</span>
                </>
              ) : (
                <>
                  <Play size={13} />
                  <span>Execute Snapshot</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
