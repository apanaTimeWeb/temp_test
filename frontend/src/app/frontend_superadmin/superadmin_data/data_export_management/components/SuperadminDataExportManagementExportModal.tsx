// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementExportModal.tsx
'use client';

/**
 * @file SuperadminDataExportManagementExportModal.tsx
 * @description Modal dialog for configuring honest row-scoped CSV/JSON tenant or branch exports.
 */

import React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { X, Download, Info } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import type {
  TenantOption,
  BranchOption,
  ExportScope,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/types/superadmin_data_export_management.types';
import {
  CreateExportSchema,
  type CreateExportFormData,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/schemas/superadmin_data_export_management.schemas';
import {
  DEFAULT_EXPORT_ENTITIES,
  EXPORT_DATA_ENTITIES,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/constants/superadmin_data_export_management.constants';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateExportFormData) => void;
  isSubmitting: boolean;
  tenants: TenantOption[];
  branches: BranchOption[];
  initialScope?: ExportScope;
  initialTenantId?: string | null;
  initialBranchId?: string | null;
}

export function SuperadminDataExportManagementExportModal({
  isOpen, onClose, onSubmit, isSubmitting, tenants, branches,
  initialScope = 'TENANT', initialTenantId = null, initialBranchId = null,
}: ExportModalProps) {
  const t = useTranslations('SUPERADMIN_DATA_EXPORT_MANAGEMENT');
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  useModalScrollLock(isOpen);
  const { register, handleSubmit, watch, control, reset, formState: { errors, isDirty } } = useForm<CreateExportFormData>({
    resolver: zodResolver(CreateExportSchema),
    defaultValues: {
      scope: initialScope, tenantId: initialTenantId ?? tenants[0]?.id ?? '', branchId: initialBranchId ?? '',
      format: 'XLSX', includeMedia: false, entities: [...DEFAULT_EXPORT_ENTITIES], reason: '',
    },
  });

  const currentScope = watch('scope');
  const currentTenantId = watch('tenantId');
  const currentFormat = watch('format');
  const currentIncludeMedia = Boolean(watch('includeMedia'));
  const filteredBranches = React.useMemo(() => branches.filter((b) => b.tenantId === currentTenantId), [branches, currentTenantId]);

  React.useEffect(() => {
    if (isOpen) {
      reset({
        scope: initialScope, tenantId: initialTenantId ?? tenants[0]?.id ?? '', branchId: initialBranchId ?? '',
        format: 'XLSX', includeMedia: false, entities: [...DEFAULT_EXPORT_ENTITIES], reason: '',
      });
    }
  }, [isOpen, initialScope, initialTenantId, initialBranchId, tenants, reset]);

  React.useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && !isSubmitting) { e.preventDefault(); onClose(); } };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus(); };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  return (
    <ModalPortal><div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-xs"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !isSubmitting && !isDirty) onClose(); }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-overlay border border-border shadow-dialog motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-info-bg text-info-text">
              <Download className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="export-modal-title" className="text-base font-semibold text-text-primary">{t('modal_title')}</h2>
              <p className="text-xs text-text-secondary">{t('modal_subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('modal_close_aria')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-primary mb-1.5">{t('modal_scope_label')}</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={`flex items-center gap-2 min-h-11 px-3 py-2 rounded-lg border text-xs cursor-pointer ${currentScope === 'TENANT' ? 'border-border-focus bg-primary-subtle text-primary-text font-semibold' : 'border-border text-text-secondary hover:bg-surface-hover'}`}>
                <input type="radio" value="TENANT" {...register('scope')} className="sr-only" />
                <span>{t('modal_scope_tenant')}</span>
              </label>
              <label className={`flex items-center gap-2 min-h-11 px-3 py-2 rounded-lg border text-xs cursor-pointer ${currentScope === 'BRANCH' ? 'border-border-focus bg-purple-bg text-purple-text font-semibold' : 'border-border text-text-secondary hover:bg-surface-hover'}`}>
                <input type="radio" value="BRANCH" {...register('scope')} className="sr-only" />
                <span>{t('modal_scope_branch')}</span>
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="export-tenant-select" className="block text-xs font-medium text-text-primary mb-1">{t('modal_tenant_label')}</label>
            <select id="export-tenant-select" {...register('tenantId')} className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring">
              {tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>{tenant.name} ({tenant.code})</option>
              ))}
            </select>
            {errors.tenantId && <span className="text-xs text-danger-text mt-0.5 block">{errors.tenantId.message}</span>}
          </div>

          {currentScope === 'BRANCH' && (
            <div>
              <label htmlFor="export-branch-select" className="block text-xs font-medium text-text-primary mb-1">{t('modal_branch_label')}</label>
              <select id="export-branch-select" {...register('branchId')} className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring">
                <option value="">{t('modal_branch_placeholder')}</option>
                {filteredBranches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
                ))}
              </select>
              {errors.branchId && <span className="text-xs text-danger-text mt-0.5 block">{errors.branchId.message}</span>}
            </div>
          )}

          <div>
            <label htmlFor="export-format-select" className="block text-xs font-medium text-text-primary mb-1">{t('modal_format_label')}</label>
            <select id="export-format-select" {...register('format')} data-testid="superadmin_data_export_management-format-select" className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring">
              <option value="XLSX">{t('format_xlsx')}</option>
              <option value="ZIP">{t('format_zip')}</option>
              <option value="CSV">{t('format_csv')}</option>
              <option value="JSON">{t('format_json')}</option>
            </select>
          </div>

          {(currentFormat === 'XLSX' || currentFormat === 'ZIP') && (
            <label className="flex items-start gap-2.5 min-h-11 px-3 py-2.5 rounded-lg border border-border bg-surface text-xs text-text-primary cursor-pointer hover:bg-surface-hover">
              <input
                id="export-include-media"
                type="checkbox"
                {...register('includeMedia')}
                data-testid="superadmin_data_export_management-include-media"
                className="mt-0.5 rounded text-primary-text focus:ring-focus-ring"
              />
              <span>
                <span className="font-medium block">{t('modal_include_media_label')}</span>
                <span className="text-text-secondary block mt-0.5">
                  {currentScope === 'TENANT' || currentIncludeMedia || currentFormat === 'ZIP' ? t('modal_bundle_zip_hint') : t('modal_single_xlsx_hint')}
                </span>
              </span>
            </label>
          )}

          <div>
            <label className="block text-xs font-medium text-text-primary mb-1">{t('modal_entities_label')}</label>
            <Controller
              name="entities"
              control={control}
              render={({ field }) => (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {EXPORT_DATA_ENTITIES.map((entity) => {
                    const isChecked = field.value.includes(entity.id);
                    return (
                      <label key={entity.id} className="flex items-center gap-2 min-h-11 px-2.5 py-2 rounded-lg border border-border bg-surface text-text-primary cursor-pointer hover:bg-surface-hover">
                        <input
                          id={`sa-export-entity-${entity.id}`}
                          name={`exportEntity_${entity.id}`}
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => field.onChange(e.target.checked ? [...field.value, entity.id] : field.value.filter((id) => id !== entity.id))}
                          className="rounded text-primary-text focus:ring-focus-ring"
                        />
                        <span className="truncate">{t(entity.labelKey)}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            />
            {errors.entities && <span className="text-xs text-danger-text mt-0.5 block">{errors.entities.message}</span>}
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-xs text-text-secondary">
            <Info className="w-4 h-4 text-info-text shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t('modal_isolation_hint')}</span>
          </div>

          <div>
            <label htmlFor="export-reason-input" className="block text-xs font-medium text-text-primary mb-1">{t('modal_reason_label')}</label>
            <input
              id="export-reason-input"
              maxLength={250}
              type="text"
              {...register('reason')}
              placeholder={t('modal_reason_placeholder')}
              className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            />
            {errors.reason && <span className="text-xs text-danger-text mt-0.5 block">{errors.reason.message}</span>}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-11 px-4 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('modal_cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-lg shadow-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {isSubmitting ? t('modal_submitting') : t('modal_submit')}
            </button>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
}
