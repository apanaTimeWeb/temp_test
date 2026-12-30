// components/SuperadminDataBackupOperationsScheduleModal.tsx
// RESPONSIBILITY: RHF v7 + Zod modal for creating or configuring automated backup policies. No direct API calls.
'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, CalendarClock, Loader2, Plus, Save } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import type { SuperadminBackupLibraryOption, SuperadminBackupSchedule } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/types/superadmin_data_backup_operations.types';
import {
  SuperadminBackupScheduleSchema,
  type SuperadminBackupScheduleFormValues,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/schemas/superadmin_data_backup_operations.schemas';
import {
  SUPERADMIN_BACKUP_FREQUENCIES,
  SUPERADMIN_BACKUP_STORAGE_TARGETS,
  SUPERADMIN_BACKUP_ENCRYPTION_STANDARDS,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/constants/superadmin_data_backup_operations.constants';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminDataBackupOperationsScheduleModalProps {
  isOpen: boolean;
  initialSchedule?: SuperadminBackupSchedule | null;
  libraries?: readonly SuperadminBackupLibraryOption[];
  onClose: () => void;
  onSubmit: (values: SuperadminBackupScheduleFormValues) => void;
  isSubmitting: boolean;
}

const DEFAULT_SCHEDULE_VALUES: SuperadminBackupScheduleFormValues = {
  name: '',
  frequency: 'DAILY',
  cronExpression: '0 0 * * *',
  scope: 'FULL_PLATFORM',
  libraryId: '',
  storageTarget: 'LOCAL_DISK',
  retentionDays: 30,
  encryptionStandard: 'NONE',
  isActive: true,
};

export function SuperadminDataBackupOperationsScheduleModal({
  isOpen,
  initialSchedule,
  libraries = [],
  onClose,
  onSubmit,
  isSubmitting,
}: SuperadminDataBackupOperationsScheduleModalProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  useModalScrollLock(isOpen);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<SuperadminBackupScheduleFormValues>({
    resolver: zodResolver(SuperadminBackupScheduleSchema),
    defaultValues: DEFAULT_SCHEDULE_VALUES,
  });

  useEffect(() => {
    if (!isOpen) return;
    if (initialSchedule) {
      reset({
        name: initialSchedule.name, frequency: initialSchedule.frequency, cronExpression: initialSchedule.cronExpression,
        scope: initialSchedule.scope, libraryId: initialSchedule.libraryId ?? '', storageTarget: initialSchedule.storageTarget, retentionDays: initialSchedule.retentionDays,
        encryptionStandard: initialSchedule.encryptionStandard, isActive: initialSchedule.isActive,
      });
    } else reset(DEFAULT_SCHEDULE_VALUES);
  }, [isOpen, initialSchedule, reset]);

  const selectedFrequency = watch('frequency');

  const DEFAULT_SCHEDULE_CLASS = 'min-h-11 w-full px-3 py-2 rounded-lg bg-input border border-border text-text-primary focus:outline-none focus:border-border-focus text-xs';
  const handleFrequencyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as 'HOURLY_WAL' | 'DAILY' | 'TWICE_DAILY' | 'WEEKLY';
    setValue('frequency', val);
    const matched = SUPERADMIN_BACKUP_FREQUENCIES.find((f) => f.value === val);
    if (matched) {
      setValue('cronExpression', matched.cron);
    }
  };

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
      aria-labelledby="schedule-modal-title"
      data-testid="data_backup-create-schedule-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) handleModalClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-overlay shadow-dialog motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-200">
        <div className="flex items-center justify-between p-4 border-b border-border bg-surface">
          <div className="flex items-center gap-2 text-text-primary font-bold text-sm">
            <span className="p-1.5 rounded-lg bg-primary-subtle text-primary-text">
              <CalendarClock size={16} aria-hidden="true" />
            </span>
            <span id="schedule-modal-title">
              {initialSchedule ? 'Edit Automated Backup Schedule' : 'Create Automated Backup Schedule'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleModalClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4 text-xs">
          <div>
            <label htmlFor="schedule-name" className="block font-semibold text-text-secondary mb-1">Policy / Schedule Name</label>
            <input
              id="schedule-name"
              maxLength={64}
              type="text"
              {...register('name')}
              placeholder="e.g. Daily Tenant Database Snapshot"
              className={DEFAULT_SCHEDULE_CLASS}
            />
            {errors.name && <span className="text-danger-text text-xs mt-1 block" role="alert">{errors.name.message}</span>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="schedule-frequency" className="block font-semibold text-text-secondary mb-1">Frequency Preset</label>
              <select id="schedule-frequency" name="frequency" value={selectedFrequency} onChange={handleFrequencyChange} className={DEFAULT_SCHEDULE_CLASS}>
                {SUPERADMIN_BACKUP_FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="schedule-cron" className="block font-semibold text-text-secondary mb-1">Cron Expression</label>
              <input id="schedule-cron" maxLength={64} type="text" {...register('cronExpression')} className="min-h-11 w-full px-3 py-2 rounded-lg bg-input border border-border text-primary-text font-mono text-xs focus:outline-none focus:border-border-focus" />
              {errors.cronExpression && <span className="text-danger-text text-xs mt-1 block" role="alert">{errors.cronExpression.message}</span>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="schedule-scope" className="block font-semibold text-text-secondary mb-1">Backup Scope</label>
              <select id="schedule-scope" {...register('scope')} className={DEFAULT_SCHEDULE_CLASS}>
                <option value="FULL_PLATFORM">Full Platform Recovery</option>
                <option value="TENANT_DATABASES">Tenant PostgreSQL DBs Only</option>
                <option value="TENANT_SNAPSHOT">Single Tenant Snapshot</option>
                <option value="BINARY_BLOBS">Binary Object Blobs Only</option>
              </select>
            </div>
            <div>
              <label htmlFor="schedule-retention" className="block font-semibold text-text-secondary mb-1">Retention Window (Days)</label>
              <input id="schedule-retention" type="number" min={1} max={3650} {...register('retentionDays', { valueAsNumber: true })} className={DEFAULT_SCHEDULE_CLASS} />
              {errors.retentionDays && <span className="text-danger-text text-xs mt-1 block" role="alert">{errors.retentionDays.message}</span>}
            </div>
          </div>

          {watch('scope') === 'TENANT_SNAPSHOT' && (
            <div>
              <label htmlFor="schedule-library-id" className="block font-semibold text-text-secondary mb-1">Target Library</label>
              <select id="schedule-library-id" {...register('libraryId')} className={DEFAULT_SCHEDULE_CLASS}>
                <option value="">Select a library...</option>
                {libraries.map((lib) => (
                  <option key={lib.id} value={lib.id}>{lib.name}{lib.code ? ` (${lib.code})` : ''}</option>
                ))}
              </select>
              {errors.libraryId && <span className="text-danger-text text-xs mt-1 block" role="alert">{errors.libraryId.message}</span>}
            </div>
          )}

          <div>
            <label htmlFor="schedule-storage-target" className="block font-semibold text-text-secondary mb-1">Target Storage Cluster</label>
            <select
              id="schedule-storage-target"
              {...register('storageTarget')}
              className={DEFAULT_SCHEDULE_CLASS}
            >
              {SUPERADMIN_BACKUP_STORAGE_TARGETS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="schedule-encryption" className="block font-semibold text-text-secondary mb-1">Encryption Standard</label>
            <select
              id="schedule-encryption"
              {...register('encryptionStandard')}
              className={DEFAULT_SCHEDULE_CLASS}
            >
              {SUPERADMIN_BACKUP_ENCRYPTION_STANDARDS.map((enc) => (
                <option key={enc.value} value={enc.value}>
                  {enc.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-surface">
            <div>
              <span className="text-xs font-semibold text-text-primary block">
                Policy Active Status
              </span>
              <span className="text-xs text-text-secondary">
                Activate automated backup schedule immediately upon creation
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={watch('isActive')}
              aria-label="Toggle policy active status"
              onClick={() => setValue('isActive', !watch('isActive'), { shouldDirty: true })}
              className={`relative flex items-center w-14 h-7 p-1 rounded-full cursor-pointer shrink-0 motion-safe:transition-all motion-safe:duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                watch('isActive')
                  ? 'bg-success'
                  : 'bg-input border border-border'
              }`}
            >
              <span
                aria-hidden="true"
                className={`relative z-10 flex items-center justify-center w-5 h-5 rounded-full bg-card shadow-sm motion-safe:transition-transform motion-safe:duration-300 ease-out select-none ${
                  watch('isActive')
                    ? 'translate-x-7 text-success-text'
                    : 'translate-x-0 text-text-secondary'
                }`}
              >
                <span className="text-xs leading-none select-none font-bold">⏻</span>
              </span>
            </button>
          </div>

          <div className="pt-3 border-t border-border flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
            <button
              type="button"
              onClick={handleModalClose}
              disabled={isSubmitting}
              className="min-h-11 px-3.5 py-2 rounded-lg font-semibold text-text-secondary hover:bg-surface-hover border border-border motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-lg font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-colors disabled:opacity-50 min-w-32 justify-center cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  {initialSchedule ? <Save size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
                  <span>{initialSchedule ? 'Save Changes' : 'Create Policy'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
}
