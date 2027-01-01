// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationValidationCard.tsx
'use client';

/** @file SuperadminDataImportMigrationValidationCard.tsx - Pre-flight dry-run validation & DB duplicate summary. */

import React from 'react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, AlertTriangle, XCircle, Copy, Database, ShieldCheck, X } from 'lucide-react';
import type { PreflightValidationResult } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/types/superadmin_data_import_migration.types';
import { formatNumberWithCommas } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/utils/superadmin_data_import_migration_formatters';

interface ValidationCardProps {
  result: PreflightValidationResult;
  onCommit: (takeRollbackSnapshot: boolean) => void;
  onDismiss: () => void;
  isCommitting: boolean;
}

export function SuperadminDataImportMigrationValidationCard({
  result, onCommit, onDismiss, isCommitting,
}: ValidationCardProps) {
  const t = useTranslations('SUPERADMIN_DATA_IMPORT_MIGRATION');
  const [takeSnapshot, setTakeSnapshot] = React.useState(true);

  return (
    <div className="p-5 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${result.canProceed ? 'bg-success-bg text-success-text' : 'bg-warning-bg text-warning-text'}`}>
            {result.canProceed ? <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> : <AlertTriangle className="w-5 h-5" aria-hidden="true" />}
          </div>
          <div>
            <h2 className="text-base font-semibold text-text-primary">{t('val_title')}</h2>
            <p className="text-xs text-text-secondary">
              {t('val_subtitle', { fileName: result.fileName, entityType: result.entityType })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('val_dismiss_aria')}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
        <div className="p-3 rounded-xl bg-surface border border-border">
          <span className="text-xs font-medium text-text-secondary">{t('val_total')}</span>
          <p className="text-lg font-bold text-text-primary mt-1 tabular-nums">{formatNumberWithCommas(result.totalRows)}</p>
        </div>
        <div className="p-3 rounded-xl bg-success-bg border border-border">
          <span className="text-xs font-medium text-success-text">{t('val_valid')}</span>
          <p className="text-lg font-bold text-success-text mt-1 tabular-nums">{formatNumberWithCommas(result.validRows)}</p>
        </div>
        <div className="p-3 rounded-xl bg-danger-bg border border-border">
          <span className="text-xs font-medium text-danger-text">{t('val_invalid')}</span>
          <p className="text-lg font-bold text-danger-text mt-1 tabular-nums">{formatNumberWithCommas(result.invalidRows)}</p>
        </div>
        <div className="p-3 rounded-xl bg-warning-bg border border-border">
          <span className="text-xs font-medium text-warning-text">{t('val_duplicates')}</span>
          <p className="text-lg font-bold text-warning-text mt-1 tabular-nums">{formatNumberWithCommas(result.duplicateRows)}</p>
        </div>
      </div>

      {result.issues.length > 0 && (
        <div className="mt-4 border border-border rounded-xl overflow-hidden">
          <div className="p-2.5 bg-surface text-xs font-semibold text-text-primary">
            {t('val_issues_title', { count: result.issues.length })}
          </div>
          <div className="max-h-44 overflow-y-auto divide-y divide-border text-xs">
            {result.issues.map((issue, idx) => (
              <div key={`${issue.rowNumber}-${issue.field}-${issue.severity}-${idx}`} className="p-2.5 flex items-start gap-2.5 hover:bg-surface-hover">
                {issue.severity === 'ERROR' ? (
                  <XCircle className="w-4 h-4 text-danger-text shrink-0 mt-0.5" aria-hidden="true" />
                ) : issue.severity === 'DUPLICATE' ? (
                  <Copy className="w-4 h-4 text-warning-text shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-info-text shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-text-primary">Row #{issue.rowNumber} [{issue.field}]</span>
                    <span className="text-xs uppercase font-semibold px-1.5 py-0.5 rounded bg-surface text-text-secondary border border-border">{issue.severity}</span>
                  </div>
                  <p className="text-text-secondary text-xs mt-0.5">{issue.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 pt-4 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <label className="min-h-11 flex items-center gap-2 text-xs text-text-primary cursor-pointer">
          <input
            id="sa-import-take-snapshot"
            name="takeSnapshot"
            type="checkbox"
            checked={takeSnapshot}
            onChange={(e) => setTakeSnapshot(e.target.checked)}
            className="rounded text-success-text focus:ring-focus-ring"
          />
          <span className="flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-success-text shrink-0" aria-hidden="true" />
            {t('val_snapshot_label')}
          </span>
        </label>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-11 px-4 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('val_dismiss')}
          </button>
          <button
            type="button"
            onClick={() => onCommit(takeSnapshot)}
            disabled={!result.canProceed || isCommitting}
            className="min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-lg shadow-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            {isCommitting ? t('val_committing') : t('val_commit')}
          </button>
        </div>
      </div>
    </div>
  );
}
