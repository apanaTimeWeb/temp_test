// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationUploadWizard.tsx
'use client';

/** @file SuperadminDataImportMigrationUploadWizard.tsx - Reading Room CSV/JSON migration ingestion wizard. */

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { UploadCloud, FileSpreadsheet, Play, ShieldAlert, X, Info } from 'lucide-react';
import { toast } from 'sonner';
import type {
  ImportMigrationBranchOption,
  ImportMigrationLibraryOption,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api';
import {
  PreflightValidateSchema,
  type PreflightValidateFormData,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/schemas/superadmin_data_import_migration.schemas';
import {
  IMPORT_COLUMN_HINTS,
  SUPPORTED_IMPORT_EXTENSIONS,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/constants/superadmin_data_import_migration.constants';
import { extractImportFileRows } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/utils/SuperadminDataImportMigrationCsvParser';

interface UploadWizardProps {
  onRunPreflight: (data: PreflightValidateFormData) => void;
  isValidating: boolean;
  libraries: readonly ImportMigrationLibraryOption[];
  branches: readonly ImportMigrationBranchOption[];
  isLibrariesPending?: boolean;
  isBranchesPending?: boolean;
}

export function SuperadminDataImportMigrationUploadWizard({
  onRunPreflight, isValidating, libraries, branches,
  isLibrariesPending = false, isBranchesPending = false,
}: UploadWizardProps) {
  const t = useTranslations('SUPERADMIN_DATA_IMPORT_MIGRATION');
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [parsedCount, setParsedCount] = React.useState(0);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<PreflightValidateFormData>({
    resolver: zodResolver(PreflightValidateSchema),
    defaultValues: {
      tenantId: '', branchId: '', entityType: 'MEMBERS', duplicateStrategy: 'SKIP',
      fileName: '', fileSizeBytes: 0, rows: [],
    },
  });

  const selectedTenantId = watch('tenantId');
  const selectedEntity = watch('entityType');
  const filteredBranches = React.useMemo(
    () => branches.filter((b) => b.libraryId === selectedTenantId),
    [branches, selectedTenantId],
  );

  React.useEffect(() => {
    if (!selectedTenantId) { setValue('branchId', ''); return; }
    const currentBranch = watch('branchId');
    if (!filteredBranches.some((b) => b.id === currentBranch)) {
      setValue('branchId', filteredBranches[0]?.id ?? '', { shouldValidate: false });
    }
  }, [selectedTenantId, filteredBranches, setValue, watch]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const hasAllowedExt = SUPPORTED_IMPORT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const hasDangerousDoubleExt = /\.(php|phtml|exe|sh|bat|cmd|ps1|js|mjs|vbs|dll|scr)\./i.test(lowerName);
    if (!hasAllowedExt || hasDangerousDoubleExt) {
      e.target.value = '';
      toast.error(t('toast_unsupported_file'), { id: 'import-migration-file-error' });
      return;
    }
    if (file.size === 0) {
      e.target.value = '';
      toast.error(t('toast_empty_file'), { id: 'import-migration-file-error' });
      return;
    }
    const extracted = await extractImportFileRows(file);
    if (!extracted.rows || extracted.rows.length === 0) {
      e.target.value = '';
      toast.error(t('toast_no_rows'), { id: 'import-migration-file-error' });
      return;
    }
    setSelectedFile(file);
    setParsedCount(extracted.rows.length);
    setValue('fileName', file.name, { shouldValidate: true });
    setValue('fileSizeBytes', file.size, { shouldValidate: true });
    setValue('rows', extracted.rows, { shouldValidate: true });
    setValue('rowCount', extracted.rowCount, { shouldValidate: false });
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setParsedCount(0);
    setValue('fileName', '', { shouldValidate: false });
    setValue('fileSizeBytes', 0, { shouldValidate: false });
    setValue('rows', [], { shouldValidate: false });
    setValue('rowCount', undefined, { shouldValidate: false });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="p-5 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex items-center gap-3 pb-3 border-b border-border">
        <div className="p-2.5 rounded-xl bg-warning-bg text-warning-text">
          <UploadCloud className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-text-primary">{t('wizard_title')}</h2>
          <p className="text-xs text-text-secondary">{t('wizard_subtitle')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onRunPreflight)} className="mt-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="import-tenant-select" className="block text-xs font-medium text-text-primary mb-1">{t('wizard_library_label')}</label>
            <select
              id="import-tenant-select"
              {...register('tenantId')}
              aria-label={t('wizard_library_aria')}
              className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            >
              <option value="">{isLibrariesPending ? t('wizard_loading_libraries') : t('wizard_select_library')}</option>
              {libraries.map((lib) => (
                <option key={lib.id} value={lib.id}>{lib.name}{lib.code ? ` (${lib.code})` : ''}</option>
              ))}
            </select>
            {errors.tenantId && <span className="text-xs text-danger-text mt-0.5 block">{errors.tenantId.message}</span>}
          </div>

          <div>
            <label htmlFor="import-branch-select" className="block text-xs font-medium text-text-primary mb-1">{t('wizard_branch_label')}</label>
            <select
              id="import-branch-select"
              {...register('branchId')}
              aria-label={t('wizard_branch_aria')}
              disabled={!selectedTenantId || isBranchesPending}
              className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary disabled:opacity-50 focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            >
              <option value="">{!selectedTenantId ? t('wizard_select_library_first') : filteredBranches.length === 0 ? t('wizard_no_branches') : t('wizard_select_branch')}</option>
              {filteredBranches.map((br) => (
                <option key={br.id} value={br.id}>{br.name}{br.code ? ` (${br.code})` : ''}</option>
              ))}
            </select>
            {errors.branchId && <span className="text-xs text-danger-text mt-0.5 block">{errors.branchId.message}</span>}
          </div>

          <div>
            <label htmlFor="import-entity-select" className="block text-xs font-medium text-text-primary mb-1">{t('wizard_entity_label')}</label>
            <select
              id="import-entity-select"
              {...register('entityType')}
              aria-label={t('wizard_entity_aria')}
              className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            >
              <option value="MEMBERS">{t('entity_members')}</option>
              <option value="SEATS">{t('entity_seats')}</option>
              <option value="LOCKERS">{t('entity_lockers')}</option>
              <option value="PAYMENTS">{t('entity_payments')}</option>
            </select>
          </div>

          <div>
            <label htmlFor="import-duplicate-strategy" className="block text-xs font-medium text-text-primary mb-1">{t('wizard_strategy_label')}</label>
            <select
              id="import-duplicate-strategy"
              {...register('duplicateStrategy')}
              aria-label={t('wizard_strategy_aria')}
              className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            >
              <option value="SKIP">{t('strategy_skip')}</option>
              <option value="OVERWRITE">{t('strategy_overwrite')}</option>
              <option value="ERROR">{t('strategy_error')}</option>
            </select>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-text-secondary">
          <Info className="w-4 h-4 text-info-text shrink-0 mt-0.5" aria-hidden="true" />
          <span><strong className="text-text-primary">{t('wizard_columns_label')}</strong> {IMPORT_COLUMN_HINTS[selectedEntity]}</span>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="import-file-input" className="block text-xs font-medium text-text-primary">{t('wizard_file_label')}</label>
            {selectedFile && (
              <button
                type="button"
                onClick={handleClearFile}
                className="min-h-11 inline-flex items-center gap-1 px-2 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                {t('wizard_clear_file')}
              </button>
            )}
          </div>
          <div className="relative border-2 border-dashed border-border hover:border-border-focus rounded-xl p-5 text-center motion-safe:transition-colors bg-surface">
            <input
              id="import-file-input"
              ref={fileInputRef}
              type="file"
              accept={SUPPORTED_IMPORT_EXTENSIONS.join(',')}
              onChange={handleFileChange}
              aria-label={t('wizard_upload_aria')}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex flex-col items-center pointer-events-none">
              <FileSpreadsheet className="w-8 h-8 text-warning-text mb-2" aria-hidden="true" />
              {selectedFile ? (
                <div>
                  <span className="text-xs font-semibold text-text-primary">{selectedFile.name}</span>
                  <span className="text-xs text-text-secondary block">{t('wizard_file_ready', { sizeKb: (selectedFile.size / 1024).toFixed(1), count: parsedCount })}</span>
                </div>
              ) : (
                <div>
                  <span className="text-xs font-medium text-text-primary">{t('wizard_drop_title')}</span>
                  <span className="text-xs text-text-secondary block mt-0.5">{t('wizard_drop_hint')}</span>
                </div>
              )}
            </div>
          </div>
          {errors.fileName && <span className="text-xs text-danger-text mt-1 block">{errors.fileName.message}</span>}
          {errors.rows && !errors.fileName && <span className="text-xs text-danger-text mt-1 block">{errors.rows.message}</span>}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <ShieldAlert className="w-3.5 h-3.5 text-warning-text shrink-0" aria-hidden="true" />
            <span>{t('wizard_preflight_note')}</span>
          </div>

          <button
            type="submit"
            disabled={!selectedFile || isValidating}
            className="w-full sm:w-auto min-h-11 group inline-flex items-center justify-center gap-2.5 px-5 py-2.5 text-xs font-semibold text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-xl shadow-card motion-safe:hover:scale-[1.01] motion-safe:active:scale-[0.98] motion-safe:transition-all motion-safe:duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <span className="p-1 rounded-md bg-surface text-text-primary border border-border motion-safe:group-hover:scale-110 motion-safe:transition-transform">
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            </span>
            <span>{isValidating ? t('wizard_submitting') : t('wizard_submit')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
