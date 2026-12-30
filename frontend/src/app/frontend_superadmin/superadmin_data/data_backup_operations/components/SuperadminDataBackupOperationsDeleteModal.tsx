// components/SuperadminDataBackupOperationsDeleteModal.tsx
// RESPONSIBILITY: Accessible confirmation dialog for deleting a backup policy schedule (no browser confirm()).
'use client';

import { useEffect, useRef } from 'react';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import type { SuperadminBackupSchedule } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/types/superadmin_data_backup_operations.types';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminDataBackupOperationsDeleteModalProps {
  schedule: SuperadminBackupSchedule | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: (id: string) => void;
}

export function SuperadminDataBackupOperationsDeleteModal({
  schedule,
  isDeleting,
  onCancel,
  onConfirm,
}: SuperadminDataBackupOperationsDeleteModalProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  useModalScrollLock(Boolean(schedule));

  useEffect(() => {
    if (!schedule) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus();
    };
  }, [schedule, isDeleting, onCancel]);

  if (!schedule) return null;

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-xs p-3 sm:p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-schedule-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-danger bg-overlay shadow-dialog overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-border bg-surface">
          <div className="flex items-center gap-2 font-bold text-sm text-danger-text">
            <AlertTriangle size={16} aria-hidden="true" />
            <span id="delete-schedule-modal-title">Delete Backup Schedule</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Close confirmation dialog"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="p-5 space-y-4 text-xs">
          <p className="text-text-primary leading-relaxed">
            Are you sure you want to delete schedule <strong className="font-semibold">{schedule.name}</strong> ({schedule.cronExpression})? Existing backup snapshots remain preserved.
          </p>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onCancel}
              disabled={isDeleting}
              className="min-h-11 px-4 py-2 rounded-lg border border-border bg-card text-text-primary font-semibold hover:bg-surface-hover cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onConfirm(schedule.id)}
              disabled={isDeleting}
              className="min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-danger text-on-danger font-bold hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              {isDeleting ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <Trash2 size={14} aria-hidden="true" />}
              <span>{isDeleting ? 'Deleting...' : 'Delete Schedule'}</span>
            </button>
          </div>
        </div>
      </div>
    </div></ModalPortal>
  );
}
