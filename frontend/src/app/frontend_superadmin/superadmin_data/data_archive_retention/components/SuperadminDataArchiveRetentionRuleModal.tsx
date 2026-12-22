// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionRuleModal.tsx
'use client';

/**
 * @file SuperadminDataArchiveRetentionRuleModal.tsx
 * @description Modal dialog for adjusting Retention Policy parameters and auto-purge intervals.
 */

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, Settings, ShieldCheck } from 'lucide-react';
import type { RetentionRuleRecord } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';
import {
  UpdateRetentionRuleSchema,
  type UpdateRetentionRuleFormData,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/schemas/superadmin_data_archive_retention.schemas';

interface RuleModalProps {
  isOpen: boolean;
  rule: RetentionRuleRecord | null;
  onClose: () => void;
  onSave: (data: UpdateRetentionRuleFormData) => void;
  isSaving: boolean;
}

export function SuperadminDataArchiveRetentionRuleModal({
  isOpen,
  rule,
  onClose,
  onSave,
  isSaving,
}: RuleModalProps) {
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UpdateRetentionRuleFormData>({
    resolver: zodResolver(UpdateRetentionRuleSchema),
    defaultValues: {
      ruleId: rule?.id ?? '',
      retentionPeriodDays: rule?.retentionPeriodDays ?? 365,
      postRetentionAction: rule?.postRetentionAction ?? 'ARCHIVE_TO_COLD_STORAGE',
      targetStorageTier: rule?.targetStorageTier ?? 'COLD_GLACIER_VAULT',
      isEnabled: rule?.isEnabled ?? true,
    },
  });

  React.useEffect(() => {
    if (rule) {
      reset({
        ruleId: rule.id,
        retentionPeriodDays: rule.retentionPeriodDays,
        postRetentionAction: rule.postRetentionAction,
        targetStorageTier: rule.targetStorageTier,
        isEnabled: rule.isEnabled,
      });
    }
  }, [rule, reset]);

  React.useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus();
    };
  }, [isOpen, isSaving, onClose]);

  if (!isOpen || !rule) return null;

  const currentDays = watch('retentionPeriodDays');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rule-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-overlay-backdrop backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-overlay border border-border shadow-dialog motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-info-bg text-info-text border border-border">
              <Settings className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="rule-modal-title" className="text-base font-semibold text-text-primary">
                Configure Retention Policy
              </h2>
              <p className="text-xs text-text-secondary font-mono">
                {rule.entityType}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-lg text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSave)} className="p-5 space-y-4">
          <div>
            <label htmlFor="retention-duration-days" className="block text-xs font-medium text-text-secondary mb-1">
              Retention Duration (Days) *
            </label>
            <div className="flex items-center gap-3">
              <input id="retention-duration-days" maxLength={100}
                type="number"
                min={1}
                {...register('retentionPeriodDays', { valueAsNumber: true })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring"
              />
              <span className="text-xs font-medium text-text-secondary shrink-0 font-mono">
                (~{(currentDays / 365).toFixed(1)} years)
              </span>
            </div>
            {errors.retentionPeriodDays && (
              <span className="text-xs text-danger-text mt-0.5 block" role="alert">
                {errors.retentionPeriodDays.message}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="retention-post-action" className="block text-xs font-medium text-text-secondary mb-1">
              Post-Retention Action *
            </label>
            <select
              id="retention-post-action"
              {...register('postRetentionAction')}
              className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring"
            >
              <option value="ARCHIVE_TO_COLD_STORAGE">Archive to Cold Storage (Safe)</option>
              <option value="HARD_PURGE">Hard Purge / Permanent Deletion</option>
              <option value="LEGAL_HOLD">Enforce Statutory Legal Hold</option>
            </select>
          </div>

          <div>
            <label htmlFor="retention-storage-tier" className="block text-xs font-medium text-text-secondary mb-1">
              Target Storage Tier *
            </label>
            <select
              id="retention-storage-tier"
              {...register('targetStorageTier')}
              className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring"
            >
              <option value="COLD_GLACIER_VAULT">Cold Glacier Vault (Lowest Cost)</option>
              <option value="WARM_S3_STANDARD">Warm S3 Standard (Fast Retrieval)</option>
              <option value="HOT_POSTGRES">Hot PostgreSQL Database</option>
            </select>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-surface">
            <div>
              <span className="text-xs font-semibold text-text-primary block">
                Automated Policy Execution
              </span>
              <span className="text-xs text-text-secondary">
                Auto-purge and archive runs according to defined scheduler cron
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={watch('isEnabled')}
              aria-label="Toggle automated policy execution"
              onClick={() => setValue('isEnabled', !watch('isEnabled'), { shouldDirty: true })}
              className={`relative flex items-center w-14 h-7 p-1 rounded-full cursor-pointer shrink-0 motion-safe:transition-all motion-safe:duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                watch('isEnabled')
                  ? 'bg-success'
                  : 'bg-input border border-border'
              }`}
            >
              <span
                aria-hidden="true"
                className={`relative z-10 flex items-center justify-center w-5 h-5 rounded-full bg-card shadow-sm motion-safe:transition-transform motion-safe:duration-300 ease-out select-none ${
                  watch('isEnabled')
                    ? 'translate-x-7 text-success-text'
                    : 'translate-x-0 text-text-secondary'
                }`}
              >
                <span className="text-xs leading-none select-none font-bold">⏻</span>
              </span>
            </button>
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-text-secondary hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-lg shadow-sm motion-safe:transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {isSaving ? 'Updating Policy...' : 'Save Retention Policy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
