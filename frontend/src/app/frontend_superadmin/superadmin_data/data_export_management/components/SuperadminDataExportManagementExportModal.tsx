// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementExportModal.tsx
'use client';

/**
 * @file SuperadminDataExportManagementExportModal.tsx
 * @description Modal dialog for configuring customized tenant or branch exports.
 */

import React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, Download } from 'lucide-react';
import type {
  TenantOption,
  BranchOption,
  ExportScope,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/types/superadmin_data_export_management.types';
import {
  CreateExportSchema,
  type CreateExportFormData,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/schemas/superadmin_data_export_management.schemas';
import { EXPORT_DATA_ENTITIES } from '@/app/frontend_superadmin/superadmin_data/data_export_management/constants/superadmin_data_export_management.constants';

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
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  tenants,
  branches,
  initialScope = 'TENANT',
  initialTenantId = null,
  initialBranchId = null,
}: ExportModalProps) {
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const { register, handleSubmit, watch, control, reset, formState: { errors } } = useForm<CreateExportFormData>({
    resolver: zodResolver(CreateExportSchema),
    defaultValues: {
      scope: initialScope, tenantId: initialTenantId ?? tenants[0]?.id ?? '', branchId: initialBranchId ?? '',
      format: 'ENCRYPTED_ZIP', entities: ['catalogs', 'patrons', 'circulations', 'financials'], encryptionPassword: '', reason: '',
    },
  });

  const currentScope = watch('scope');
  const currentTenantId = watch('tenantId');

  const filteredBranches = React.useMemo(() => {
    return branches.filter((b) => b.tenantId === currentTenantId);
  }, [branches, currentTenantId]);

  React.useEffect(() => {
    if (isOpen) {
      reset({
        scope: initialScope,
        tenantId: initialTenantId ?? tenants[0]?.id ?? '',
        branchId: initialBranchId ?? '',
        format: 'ENCRYPTED_ZIP',
        entities: ['catalogs', 'patrons', 'circulations', 'financials'],
        encryptionPassword: '',
        reason: '',
      });
    }
  }, [isOpen, initialScope, initialTenantId, initialBranchId, tenants, reset]);

  React.useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && !isSubmitting) { e.preventDefault(); onClose(); } };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus(); };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-xs"
      onClick={(e) => { if (e.target === e.currentTarget && !isSubmitting) onClose(); }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-overlay border border-border shadow-dialog motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-info-bg text-info-text">
              <Download className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="export-modal-title" className="text-base font-semibold text-text-primary">
                Configure Data Export Job
              </h2>
              <p className="text-xs text-text-secondary">
                Generate an isolated tenant or branch export archive.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
          {/* Scope Radio */}
          <div>
            <label className="block text-xs font-medium text-text-primary mb-1.5">
              Export Scope *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs cursor-pointer ${
                  currentScope === 'TENANT'
                    ? 'border-border-focus bg-primary-subtle text-primary-text font-semibold'
                    : 'border-border text-text-secondary hover:bg-surface-hover'
                }`}
              >
                <input type="radio" value="TENANT" {...register('scope')} className="sr-only" />
                <span>Full Library Tenant</span>
              </label>
              <label
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs cursor-pointer ${
                  currentScope === 'BRANCH'
                    ? 'border-border-focus bg-purple-bg text-purple-text font-semibold'
                    : 'border-border text-text-secondary hover:bg-surface-hover'
                }`}
              >
                <input type="radio" value="BRANCH" {...register('scope')} className="sr-only" />
                <span>Single Branch</span>
              </label>
            </div>
          </div>

          {/* Tenant Selector */}
          <div>
            <label htmlFor="export-tenant-select" className="block text-xs font-medium text-text-primary mb-1">
              Target Library Tenant *
            </label>
            <select
              id="export-tenant-select"
              {...register('tenantId')}
              className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.code})
                </option>
              ))}
            </select>
            {errors.tenantId && (
              <span className="text-xs text-danger-text mt-0.5 block">{errors.tenantId.message}</span>
            )}
          </div>

          {/* Branch Selector (if Scope == BRANCH) */}
          {currentScope === 'BRANCH' && (
            <div>
              <label htmlFor="export-branch-select" className="block text-xs font-medium text-text-primary mb-1">
                Target Branch *
              </label>
              <select
                id="export-branch-select"
                {...register('branchId')}
                className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
              >
                <option value="">Select Branch...</option>
                {filteredBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
              {errors.branchId && (
                <span className="text-xs text-danger-text mt-0.5 block">{errors.branchId.message}</span>
              )}
            </div>
          )}

          {/* Export Format */}
          <div>
            <label htmlFor="export-format-select" className="block text-xs font-medium text-text-primary mb-1">
              Export Archive Format *
            </label>
            <select
              id="export-format-select"
              {...register('format')}
              className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            >
              <option value="ENCRYPTED_ZIP">Encrypted ZIP Archive (.zip)</option>
              <option value="JSON">Raw JSON Datasets (.json)</option>
              <option value="CSV_ARCHIVE">Relational CSV Bundle (.tar.gz)</option>
              <option value="SQL_DUMP">SQL Database Dump (.sql.gz)</option>
            </select>
          </div>

          {/* Entities Checkboxes */}
          <div>
            <label className="block text-xs font-medium text-text-primary mb-1">
              Data Entities to Include *
            </label>
            <Controller
              name="entities"
              control={control}
              render={({ field }) => (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {EXPORT_DATA_ENTITIES.map((entity) => {
                    const isChecked = field.value.includes(entity.id);
                    return (
                      <label
                        key={entity.id}
                        className="flex items-center gap-2 p-2 rounded-lg border border-border bg-surface text-text-primary cursor-pointer hover:bg-surface-hover"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              field.onChange([...field.value, entity.id]);
                            } else {
                              field.onChange(field.value.filter((id) => id !== entity.id));
                            }
                          }}
                          className="rounded text-primary-text focus:ring-focus-ring"
                        />
                        <span className="truncate">{entity.label}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            />
            {errors.entities && (
              <span className="text-xs text-danger-text mt-0.5 block">{errors.entities.message}</span>
            )}
          </div>

          {/* Reason */}
          <div>
            <label htmlFor="export-reason-input" className="block text-xs font-medium text-text-primary mb-1">
              Audit Reason / Purpose *
            </label>
            <input id="export-reason-input" maxLength={250}
              type="text"
              {...register('reason')}
              placeholder="e.g. Annual library accreditation compliance audit"
              className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            />
            {errors.reason && (
              <span className="text-xs text-danger-text mt-0.5 block">{errors.reason.message}</span>
            )}
          </div>

          {/* Footer */}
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
              disabled={isSubmitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-lg shadow-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {isSubmitting ? 'Queueing Export...' : 'Generate Export Package'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
