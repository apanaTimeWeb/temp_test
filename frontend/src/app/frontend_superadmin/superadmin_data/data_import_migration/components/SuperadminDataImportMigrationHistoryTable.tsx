'use client';

// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationHistoryTable.tsx
/**
 * @file SuperadminDataImportMigrationHistoryTable.tsx
 * @description Migration Batches History, Authenticated Error CSV Download, and Instant Rollback Trigger (Feature 11).
 */

import React from 'react';
import {
  History,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Building,
  Layers,
  Download,
  Clock,
} from 'lucide-react';
import SuperadminDataImportMigrationPagination from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationPagination';
import type { ImportMigrationLibraryOption } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api';
import type { ImportBatchRecord } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/types/superadmin_data_import_migration.types';
import {
  formatTimestamp,
  formatNumberWithCommas,
  calculateSuccessRate,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/utils/superadmin_data_import_migration_formatters';

interface HistoryTableProps {
  batches: ImportBatchRecord[];
  libraries: readonly ImportMigrationLibraryOption[];
  filterStatus: string;
  filterTenant: string;
  onFilterStatusChange: (status: string) => void;
  onFilterTenantChange: (tenantId: string) => void;
  onRollbackBatch: (batchId: string) => void;
  onDownloadErrors: (batch: ImportBatchRecord) => void;
  isRollingBack: boolean;
  isDownloadingErrors?: boolean;
}

export function SuperadminDataImportMigrationHistoryTable({
  batches,
  libraries,
  filterStatus,
  filterTenant,
  onFilterStatusChange,
  onFilterTenantChange,
  onRollbackBatch,
  onDownloadErrors,
  isRollingBack,
  isDownloadingErrors = false,
}: HistoryTableProps) {
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);

  React.useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(batches.length / pageSize) - 1);
    if (page > maxPage) {
      setPage(maxPage);
    }
  }, [batches.length, page, pageSize]);

  const paginatedBatches = React.useMemo(() => {
    return batches.slice(page * pageSize, (page + 1) * pageSize);
  }, [batches, page, pageSize]);

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">
            Migration Batches & Rollback History
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Audit logs of previous library migrations, error logs, and instantaneous snapshot rollbacks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterTenant}
            onChange={(e) => {
              onFilterTenantChange(e.target.value);
              setPage(0);
            }}
            aria-label="Filter migration batches by library"
            className="px-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
          >
            <option value="ALL">All Libraries</option>
            {libraries.map((lib) => (
              <option key={lib.id} value={lib.id}>
                {lib.name}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => {
              onFilterStatusChange(e.target.value);
              setPage(0);
            }}
            aria-label="Filter migration batches by status"
            className="px-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
          >
            <option value="ALL">All Batch Statuses</option>
            <option value="VALIDATED">Validated (Pre-flight)</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
            <option value="ROLLED_BACK">Rolled Back</option>
          </select>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <th scope="col" className="py-3 px-4">Batch Number</th>
              <th scope="col" className="py-3 px-4">Target Library</th>
              <th scope="col" className="py-3 px-4">Entity Type</th>
              <th scope="col" className="py-3 px-4">Original File</th>
              <th scope="col" className="py-3 px-4">Records Progress</th>
              <th scope="col" className="py-3 px-4">Status</th>
              <th scope="col" className="py-3 px-4">Rollback Snapshot</th>
              <th scope="col" className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {paginatedBatches.map((batch) => (
              <tr
                key={batch.id}
                className="hover:bg-surface-hover motion-safe:transition-colors"
              >
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-warning-text shrink-0" aria-hidden="true" />
                    <div>
                      <span className="font-semibold text-text-primary font-mono">
                        {batch.batchNumber}
                      </span>
                      <span className="text-xs text-text-secondary block">
                        {formatTimestamp(batch.createdAt)}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-surface text-text-primary border border-border">
                    <Building className="w-3 h-3 text-warning-text" aria-hidden="true" />
                    {batch.tenantName}
                  </span>
                </td>

                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-text-secondary">
                    <Layers className="w-3 h-3 text-text-secondary" aria-hidden="true" />
                    {batch.entityType}
                  </span>
                </td>

                <td className="py-3 px-4 text-text-secondary truncate max-w-[160px]" title={batch.originalFileName}>
                  {batch.originalFileName}
                </td>

                <td className="py-3 px-4">
                  <div className="space-y-0.5">
                    <span className="font-medium text-text-primary font-mono tabular-nums">
                      {formatNumberWithCommas(batch.importedRecords)} / {formatNumberWithCommas(batch.totalRecords)}
                    </span>
                    <span className="text-xs text-text-secondary block">
                      Success: {calculateSuccessRate(batch.importedRecords, batch.totalRecords)}
                    </span>
                  </div>
                </td>

                <td className="py-3 px-4">
                  {batch.status === 'COMPLETED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-success-bg text-success-text">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      Completed
                    </span>
                  )}
                  {(batch.status === 'VALIDATED' || batch.status === 'VALIDATING' || batch.status === 'COMMITTING') && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-info-bg text-info-text">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {batch.status === 'VALIDATED' ? 'Validated' : batch.status}
                    </span>
                  )}
                  {batch.status === 'ROLLED_BACK' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-danger-bg text-danger-text">
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      Rolled Back
                    </span>
                  )}
                  {batch.status === 'FAILED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-warning-bg text-warning-text">
                      <XCircle className="w-3 h-3" aria-hidden="true" />
                      Failed
                    </span>
                  )}
                </td>

                <td className="py-3 px-4">
                  {batch.rollbackSnapshotId ? (
                    <span className="font-mono text-xs text-text-secondary">
                      {batch.rollbackSnapshotId}
                    </span>
                  ) : (
                    <span className="text-text-secondary">—</span>
                  )}
                </td>

                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {batch.errorCsvUrl && (
                      <button
                        type="button"
                        onClick={() => onDownloadErrors(batch)}
                        disabled={isDownloadingErrors}
                        title="Download Validation Error CSV"
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover disabled:opacity-50 border border-border rounded-lg motion-safe:transition-colors cursor-pointer"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        Errors
                      </button>
                    )}
                    {((batch.status === 'COMPLETED' && batch.rollbackSnapshotId) || batch.status === 'VALIDATED') && (
                      <button
                        type="button"
                        onClick={() => onRollbackBatch(batch.id)}
                        disabled={isRollingBack}
                        title="Revert batch using rollback control"
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-danger-text bg-danger-bg hover:opacity-90 disabled:opacity-50 rounded-lg motion-safe:transition-opacity cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        Rollback
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SuperadminDataImportMigrationPagination
        page={page}
        pageSize={pageSize}
        totalItems={batches.length}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(0);
        }}
        itemLabel="migration batches"
      />
    </div>
  );
}
