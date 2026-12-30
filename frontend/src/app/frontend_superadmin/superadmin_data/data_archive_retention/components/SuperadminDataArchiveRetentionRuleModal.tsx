// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionRuleModal.tsx
'use client';

/** @file SuperadminDataArchiveRetentionRuleModal.tsx - Create & Edit modal for retention rules (min 30 days parity with BE). */

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { X, Settings, ShieldCheck, Info } from 'lucide-react';
import type { RetentionRuleRecord } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';
import { RetentionRuleFormSchema, type RetentionRuleFormData } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/schemas/superadmin_data_archive_retention.schemas';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface RuleModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  rule: RetentionRuleRecord | null;
  onClose: () => void;
  onSave: (data: RetentionRuleFormData) => void;
  isSaving: boolean;
}

export function SuperadminDataArchiveRetentionRuleModal({ isOpen, mode, rule, onClose, onSave, isSaving }: RuleModalProps) {
  const t = useTranslations('SUPERADMIN_DATA_ARCHIVE_RETENTION');
  useModalScrollLock(isOpen);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isDirty } } = useForm<RetentionRuleFormData>({
    resolver: zodResolver(RetentionRuleFormSchema),
    defaultValues: {
      entityType: 'SECURITY_AUDIT_TRAILS', description: '', retentionPeriodDays: 365,
      postRetentionAction: 'ARCHIVE_TO_COLD_STORAGE', targetStorageTier: 'HOT_POSTGRES',
      autoPurgeSchedule: 'MONTHLY', isEnabled: true,
    },
  });

  React.useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && rule) {
      reset({
        ruleId: rule.id, entityType: rule.entityType, description: rule.description,
        retentionPeriodDays: Math.max(30, rule.retentionPeriodDays),
        postRetentionAction: rule.postRetentionAction, targetStorageTier: rule.targetStorageTier,
        autoPurgeSchedule: (rule.autoPurgeSchedule === 'DAILY' || rule.autoPurgeSchedule === 'WEEKLY' || rule.autoPurgeSchedule === 'MONTHLY') ? rule.autoPurgeSchedule : 'MONTHLY',
        isEnabled: rule.isEnabled,
      });
    } else {
      reset({
        ruleId: undefined, entityType: 'SECURITY_AUDIT_TRAILS', description: '',
        retentionPeriodDays: 365, postRetentionAction: 'ARCHIVE_TO_COLD_STORAGE',
        targetStorageTier: 'HOT_POSTGRES', autoPurgeSchedule: 'MONTHLY', isEnabled: true,
      });
    }
  }, [isOpen, mode, rule, reset]);

  React.useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && !isSaving) { e.preventDefault(); onClose(); } };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus(); };
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;
  if (mode === 'edit' && !rule) return null;

  const currentDays = Number(watch('retentionPeriodDays') || 0);
  const isEnabled = watch('isEnabled');

  return (
    <ModalPortal><div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rule-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-overlay-backdrop backdrop-blur-xs"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !isSaving && !isDirty) onClose(); }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-overlay border border-border shadow-dialog motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-info-bg text-info-text border border-border">
              <Settings className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="rule-modal-title" className="text-base font-semibold text-text-primary">
                {mode === 'create' ? t('modal_create_title') : t('modal_edit_title')}
              </h2>
              <p className="text-xs text-text-secondary font-mono">
                {mode === 'create' ? t('modal_create_subtitle') : rule?.entityType}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t('modal_close_aria')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSave)} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="retention-entity-type" className="block text-xs font-medium text-text-primary mb-1">{t('modal_entity_label')}</label>
              <select id="retention-entity-type" {...register('entityType')} disabled={mode === 'edit'} className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary disabled:opacity-60 focus:ring-2 focus:ring-focus-ring">
                <option value="SECURITY_AUDIT_TRAILS">{t('entity_SECURITY_AUDIT_TRAILS')}</option>
                <option value="CLOSED_PATRONS">{t('entity_CLOSED_PATRONS')}</option>
                <option value="EXPIRED_CIRCULATION_LOGS">{t('entity_EXPIRED_CIRCULATION_LOGS')}</option>
                <option value="INACTIVE_FINANCIAL_INVOICES">{t('entity_INACTIVE_FINANCIAL_INVOICES')}</option>
                <option value="ARCHIVED_SEAT_LOGS">{t('entity_ARCHIVED_SEAT_LOGS')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="retention-schedule" className="block text-xs font-medium text-text-primary mb-1">{t('modal_schedule_label')}</label>
              <select id="retention-schedule" {...register('autoPurgeSchedule')} className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring">
                <option value="DAILY">{t('schedule_DAILY')}</option>
                <option value="WEEKLY">{t('schedule_WEEKLY')}</option>
                <option value="MONTHLY">{t('schedule_MONTHLY')}</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="retention-description" className="block text-xs font-medium text-text-primary mb-1">{t('modal_desc_label')}</label>
            <input id="retention-description" type="text" maxLength={500} {...register('description')} placeholder={t('modal_desc_placeholder')} className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring" />
            {errors.description && <span className="text-xs text-danger-text mt-0.5 block" role="alert">{errors.description.message}</span>}
          </div>

          <div>
            <label htmlFor="retention-duration-days" className="block text-xs font-medium text-text-primary mb-1">{t('modal_days_label')}</label>
            <div className="flex items-center gap-3">
              <input id="retention-duration-days" type="number" min={30} max={3650} {...register('retentionPeriodDays', { valueAsNumber: true })} className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring" />
              <span className="text-xs font-medium text-text-secondary shrink-0 font-mono">
                {t('modal_years_hint', { years: (currentDays / 365).toFixed(1) })}
              </span>
            </div>
            {errors.retentionPeriodDays && <span className="text-xs text-danger-text mt-0.5 block" role="alert">{errors.retentionPeriodDays.message}</span>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="retention-post-action" className="block text-xs font-medium text-text-primary mb-1">{t('modal_action_label')}</label>
              <select id="retention-post-action" {...register('postRetentionAction')} className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring">
                <option value="ARCHIVE_TO_COLD_STORAGE">{t('action_ARCHIVE_TO_COLD_STORAGE')}</option>
                <option value="LEGAL_HOLD">{t('action_LEGAL_HOLD')}</option>
                <option value="HARD_PURGE">{t('action_HARD_PURGE')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="retention-storage-tier" className="block text-xs font-medium text-text-primary mb-1">{t('modal_tier_label')}</label>
              <select id="retention-storage-tier" {...register('targetStorageTier')} className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring">
                <option value="HOT_POSTGRES">{t('tier_HOT_POSTGRES')}</option>
                <option value="WARM_S3_STANDARD">{t('tier_WARM_S3_STANDARD')}</option>
                <option value="COLD_GLACIER_VAULT">{t('tier_COLD_GLACIER_VAULT')}</option>
              </select>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-text-secondary">
            <Info className="w-4 h-4 text-info-text shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t('modal_honest_note')}</span>
          </div>

          <div className="pt-1 flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-surface">
            <div>
              <span className="text-xs font-semibold text-text-primary block">{t('modal_toggle_title')}</span>
              <span className="text-xs text-text-secondary">{t('modal_toggle_desc')}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isEnabled}
              aria-label={t('modal_toggle_aria')}
              onClick={() => setValue('isEnabled', !isEnabled, { shouldDirty: true })}
              className={`relative flex items-center w-14 h-7 p-1 rounded-full cursor-pointer shrink-0 motion-safe:transition-all motion-safe:duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${isEnabled ? 'bg-success' : 'bg-input border border-border'}`}
            >
              <span aria-hidden="true" className={`relative z-10 flex items-center justify-center w-5 h-5 rounded-full bg-card shadow-sm motion-safe:transition-transform motion-safe:duration-300 ease-out select-none ${isEnabled ? 'translate-x-7 text-success-text' : 'translate-x-0 text-text-secondary'}`}>
                <span className="text-xs leading-none select-none font-bold">⏻</span>
              </span>
            </button>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-border">
            <button type="button" onClick={onClose} className="min-h-11 px-4 py-2 text-xs font-medium text-text-primary hover:bg-surface-hover border border-border rounded-lg cursor-pointer">{t('modal_cancel')}</button>
            <button type="submit" disabled={isSaving} className="min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-lg shadow-sm cursor-pointer">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {isSaving ? t('modal_saving') : mode === 'create' ? t('modal_create_btn') : t('modal_save_btn')}
            </button>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
}
