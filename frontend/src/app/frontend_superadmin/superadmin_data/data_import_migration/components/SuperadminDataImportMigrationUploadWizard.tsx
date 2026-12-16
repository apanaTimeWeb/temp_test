// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationUploadWizard.tsx
'use client';

/**
 * @file SuperadminDataImportMigrationUploadWizard.tsx
 * @description File ingestion wizard for library data migration (Feature 9).
 */

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UploadCloud, FileSpreadsheet, Play, ShieldAlert, X } from 'lucide-react';
import type { ImportMigrationLibraryOption } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api';
import {
  PreflightValidateSchema,
  type PreflightValidateFormData,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/schemas/superadmin_data_import_migration.schemas';
import { SUPPORTED_IMPORT_EXTENSIONS } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/constants/superadmin_data_import_migration.constants';

interface UploadWizardProps {
  onRunPreflight: (data: PreflightValidateFormData) => void;
  isValidating: boolean;
  libraries: readonly ImportMigrationLibraryOption[];
  isLibrariesPending?: boolean;
}

const MAX_PARSED_PREVIEW_ROWS = 5000;

function parseCsvLines(text: string): Record<string, unknown>[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length < 2) return [];

  const splitRow = (line: string): string[] => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const headers = splitRow(lines[0]);
  if (headers.length === 0) return [];
  const dataLines = lines.slice(1, 1 + MAX_PARSED_PREVIEW_ROWS);
  return dataLines.map((line) => {
    const values = splitRow(line);
    const record: Record<string, unknown> = {};
    headers.forEach((header, idx) => {
      if (header) {
        record[header] = values[idx] ?? '';
      }
    });
    return record;
  });
}

async function extractFileRows(file: File): Promise<{ rows?: Record<string, unknown>[]; rowCount?: number }> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.csv') && !lower.endsWith('.json')) {
    return {};
  }
  try {
    const content = await file.text();
    if (lower.endsWith('.json')) {
      const parsed = JSON.parse(content);
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { rows?: unknown }).rows)
          ? (parsed as { rows: unknown[] }).rows
          : [];
      const rows = list
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
        .slice(0, MAX_PARSED_PREVIEW_ROWS);
      return rows.length > 0 ? { rows, rowCount: rows.length } : {};
    }
    const rows = parseCsvLines(content);
    return rows.length > 0 ? { rows, rowCount: rows.length } : {};
  } catch {
    return {};
  }
}

export function SuperadminDataImportMigrationUploadWizard({
  onRunPreflight,
  isValidating,
  libraries,
  isLibrariesPending = false,
}: UploadWizardProps) {
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<PreflightValidateFormData>({
    resolver: zodResolver(PreflightValidateSchema),
    defaultValues: {
      tenantId: '',
      entityType: 'PATRONS',
      duplicateStrategy: 'SKIP',
      fileName: '',
      fileSizeBytes: 0,
    },
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setValue('fileName', file.name, { shouldValidate: true });
    setValue('fileSizeBytes', file.size, { shouldValidate: true });
    const extracted = await extractFileRows(file);
    setValue('rows', extracted.rows, { shouldValidate: false });
    setValue('rowCount', extracted.rowCount, { shouldValidate: false });
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setValue('fileName', '', { shouldValidate: false });
    setValue('fileSizeBytes', 0, { shouldValidate: false });
    setValue('rows', undefined, { shouldValidate: false });
    setValue('rowCount', undefined, { shouldValidate: false });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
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
              aria-label="Destination Library Tenant"
              className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            >
              <option value="">{isLibrariesPending ? 'Loading libraries...' : 'Select destination library...'}</option>
              {libraries.map((t) => (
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
              aria-label="Data Entity Category"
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
              aria-label="Duplicate Conflict Strategy"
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
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-medium text-text-primary">
              Migration File Source ({SUPPORTED_IMPORT_EXTENSIONS.join(', ')}) *
            </label>
            {selectedFile && (
              <button
                type="button"
                onClick={handleClearFile}
                className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="w-3 h-3" />
                Clear file
              </button>
            )}
          </div>
          <div className="relative border-2 border-dashed border-border hover:border-border-focus rounded-xl p-5 text-center motion-safe:transition-colors bg-surface">
            <input
              ref={fileInputRef}
              type="file"
              accept={SUPPORTED_IMPORT_EXTENSIONS.join(',')}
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
          {errors.fileSizeBytes && !errors.fileName && (
            <span className="text-xs text-danger-text mt-1 block">{errors.fileSizeBytes.message}</span>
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
            <span className="p-1 rounded-md bg-surface text-text-primary border border-border/30 motion-safe:group-hover:scale-110 motion-safe:transition-transform">
              <Play className="w-3.5 h-3.5 fill-current" />
            </span>
            <span>{isValidating ? 'Validating Dry Run...' : 'Run Pre-flight Dry Run'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
