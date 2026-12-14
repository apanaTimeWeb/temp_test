// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationUploadWizard.tsx
'use client';

/**
 * @file SuperadminDataImportMigrationUploadWizard.tsx
 * @description File ingestion wizard for library data migration (Feature 9).
 */

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UploadCloud, FileSpreadsheet, Play, ShieldAlert } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { IMPORT_MIGRATION_URLS } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/config/superadmin_data_import_migration.url_config';
import {
  PreflightValidateSchema,
  type PreflightValidateFormData,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/schemas/superadmin_data_import_migration.schemas';
import {
  IMPORT_ENTITY_TYPES,
  DUPLICATE_STRATEGIES,
  SUPPORTED_IMPORT_EXTENSIONS,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/constants/superadmin_data_import_migration.constants';

interface UploadWizardProps {
  onRunPreflight: (data: PreflightValidateFormData) => void;
  isValidating: boolean;
}

export function SuperadminDataImportMigrationUploadWizard({
  onRunPreflight,
  isValidating,
}: UploadWizardProps) {
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [tenants, setTenants] = React.useState<Array<{ id: string; name: string; code: string }>>([]);

  React.useEffect(() => {
    let active = true;
    void apiFetch<unknown>(`${IMPORT_MIGRATION_URLS.LIBRARIES_LIST}?limit=100&page=1`)
      .then((res) => {
        if (!active) return;
        const items = extractSuperadminArray(res) ?? [];
        const mapped = items
          .map((item) => {
            const rec = (item ?? {}) as Record<string, unknown>;
            const id = String(rec.id ?? '').trim();
            const name = String(rec.name ?? '').trim();
            const code = String(rec.code ?? '').trim();
            return id && name ? { id, name, code } : null;
          })
          .filter((x): x is { id: string; name: string; code: string } => x !== null);
        setTenants(mapped);
      })
      .catch(() => {
        if (active) setTenants([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<PreflightValidateFormData>({
    resolver: zodResolver(PreflightValidateSchema),
    defaultValues: {
      tenantId: 'tnt-delhi-central',
      entityType: 'PATRONS',
      duplicateStrategy: 'SKIP',
      fileName: '',
      fileSizeBytes: 0,
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setValue('fileName', file.name, { shouldValidate: true });
      setValue('fileSizeBytes', file.size, { shouldValidate: true });
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex items-center gap-3 pb-3 border-b border-border">
        <div className="p-2.5 rounded-xl bg-warning-bg text-warning-text">
          <UploadCloud className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-text-primary">
            Library Migration Ingestion Wizard
          </h2>
          <p className="text-xs text-text-secondary">
            Ingest legacy library records into an isolated tenant schema with automated pre-flight testing.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onRunPreflight)} className="mt-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Tenant Selector */}
          <div>
            <label className="block text-xs font-medium text-text-primary mb-1">
              Destination Library Tenant *
            </label>
            <select
              {...register('tenantId')}
              className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            >
              <option value="">{tenants.length === 0 ? 'Loading libraries...' : 'Select destination library...'}</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}{t.code ? ` (${t.code})` : ''}
                </option>
              ))}
            </select>
            {errors.tenantId && (
              <span className="text-xs text-danger-text mt-0.5 block">{errors.tenantId.message}</span>
            )}
          </div>

          {/* Entity Type Selector */}
          <div>
            <label className="block text-xs font-medium text-text-primary mb-1">
              Data Entity Category *
            </label>
            <select
              {...register('entityType')}
              className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            >
              <option value="PATRONS">Patrons & Memberships</option>
              <option value="SEATS_LOCKERS_INVENTORY">Seats & Lockers Layout Matrix (CSV / Excel)</option>
              <option value="CIRCULATION_HISTORY">Historical Checkouts & Loans</option>
              <option value="FINES_FEES">Fines & Historical Fee Invoices</option>
            </select>
          </div>

          {/* Duplicate Strategy */}
          <div>
            <label className="block text-xs font-medium text-text-primary mb-1">
              Duplicate Conflict Strategy *
            </label>
            <select
              {...register('duplicateStrategy')}
              className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            >
              <option value="SKIP">Skip Duplicates (Recommended)</option>
              <option value="OVERWRITE">Overwrite Existing Records</option>
              <option value="ERROR">Abort Entire Batch on Duplicate</option>
            </select>
          </div>
        </div>

        {/* Drag & Drop File Ingestion Area */}
        <div>
          <label className="block text-xs font-medium text-text-primary mb-1">
            Migration File Source (.csv, .xlsx, .json, .mrc) *
          </label>
          <div className="relative border-2 border-dashed border-border hover:border-border-focus rounded-xl p-5 text-center motion-safe:transition-colors bg-surface">
            <input
              type="file"
              accept=".csv,.xlsx,.json,.mrc"
              onChange={handleFileChange}
              aria-label="Upload migration file source"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex flex-col items-center pointer-events-none">
              <FileSpreadsheet className="w-8 h-8 text-warning-text mb-2" />
              {selectedFile ? (
                <div>
                  <span className="text-xs font-semibold text-text-primary">
                    {selectedFile.name}
                  </span>
                  <span className="text-xs text-text-secondary block">
                    {(selectedFile.size / 1024).toFixed(1)} KB — Ready for validation
                  </span>
                </div>
              ) : (
                <div>
                  <span className="text-xs font-medium text-text-primary">
                    Click to browse or drop migration file here
                  </span>
                  <span className="text-xs text-text-secondary block mt-0.5">
                    Supported: Excel (.xlsx), CSV, JSON, Koha MARC21 (.mrc)
                  </span>
                </div>
              )}
            </div>
          </div>
          {errors.fileName && (
            <span className="text-xs text-danger-text mt-1 block">{errors.fileName.message}</span>
          )}
        </div>

        {/* Action Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <ShieldAlert className="w-3.5 h-3.5 text-warning-text shrink-0" />
            <span>Pre-flight checks simulate data insertion without writing to the live database.</span>
          </div>

          <button
            type="submit"
            disabled={!selectedFile || isValidating}
            className="w-full sm:w-auto group inline-flex items-center justify-center gap-2.5 px-5 py-2.5 text-xs font-semibold text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-xl shadow-card motion-safe:hover:scale-[1.01] motion-safe:active:scale-[0.98] motion-safe:transition-all motion-safe:duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <span className="p-1 rounded-md bg-surface text-on-primary border border-border/30 motion-safe:group-hover:scale-110 motion-safe:transition-transform">
              <Play className="w-3.5 h-3.5 fill-current" />
            </span>
            <span>{isValidating ? 'Validating Dry Run...' : 'Run Pre-flight Dry Run'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
