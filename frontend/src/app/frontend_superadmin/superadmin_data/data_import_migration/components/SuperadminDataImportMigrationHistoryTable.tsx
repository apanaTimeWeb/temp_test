'use client';

import { SuperadminTablePagination } from '@/app/frontend_superadmin/components/SuperadminTablePagination';
// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationHistoryTable.tsx
/**
 * @file SuperadminDataImportMigrationHistoryTable.tsx
 * @description Migration Batches History, Error CSV Download, and Instant Rollback Trigger (Feature 11).
 */

import React from 'react';
import {
  History,
  RotateCcw,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  Building,
  Layers,
  Download,
} from 'lucide-react';
import type { ImportBatchRecord } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/types/superadmin_data_import_migration.types';
import {
  displayValue,
  formatTimestamp,
  formatNumberWithCommas,
  calculateSuccessRate,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/utils/superadmin_data_import_migration_formatters';

interface HistoryTableProps {
  batches: ImportBatchRecord[];
  filterStatus: string;
  onFilterStatusChange: (status: string) => void;
  onRollbackBatch: (batchId: string) => void;
  isRollingBack: boolean;
}

export function SuperadminDataImportMigrationHistoryTable({
  batches,
  filterStatus,
  onFilterStatusChange,
  onRollbackBatch,
  isRollingBack,
}: HistoryTableProps) {
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);

  const paginatedBatches = React.useMemo(() => {
    return batches.slice(page * pageSize, (page + 1) * pageSize);
  }, [batches, page, pageSize]);
  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">
            Migration Batches & Rollback History
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Audit logs of previous library migrations, error logs, and instantaneous snapshot rollbacks.
          </p>
        </div>

        <select
          value={filterStatus}
          onChange={(e) => { onFilterStatusChange(e.target.value); setPage(0); }}
          aria-label="Filter migration batches by status"
          className="px-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
        >
          <option value="ALL">All Batch Statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="FAILED">Failed</option>
          <option value="ROLLED_BACK">Rolled Back</option>
        </select>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <th className="py-3 px-4">Batch Number</th>
              <th className="py-3 px-4">Target Library</th>
              <th className="py-3 px-4">Entity Type</th>
              <th className="py-3 px-4">Original File</th>
              <th className="py-3 px-4">Records Progress</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Rollback Snapshot</th>
              <th className="py-3 px-4 text-right">Actions</th>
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
                    <History className="w-4 h-4 text-warning-text shrink-0" />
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
                    <Building className="w-3 h-3 text-warning-text" />
                    {batch.tenantName}
                  </span>
                </td>

                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-text-secondary">
                    <Layers className="w-3 h-3 text-text-secondary" />
                    {batch.entityType}
                  </span>
                </td>

                <td className="py-3 px-4 text-text-secondary truncate max-w-[140px]">
                  {batch.originalFileName}
                </td>

                <td className="py-3 px-4">
                  <div className="space-y-0.5">
                    <span className="font-medium text-text-primary font-mono">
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
                      <CheckCircle2 className="w-3 h-3" />
                      Completed
                    </span>
                  )}
                  {batch.status === 'ROLLED_BACK' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-danger-bg text-danger-text">
                      <RotateCcw className="w-3 h-3" />
                      Rolled Back
                    </span>
                  )}
                  {batch.status === 'FAILED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-warning-bg text-warning-text">
                      <XCircle className="w-3 h-3" />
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
                      <a
                        href={batch.errorCsvUrl}
                        download
                        title="Download Invalidation Error CSV"
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        Errors
                      </a>
                    )}
                    {batch.status === 'COMPLETED' && batch.rollbackSnapshotId && (
                      <button
                        type="button"
                        onClick={() => onRollbackBatch(batch.id)}
                        disabled={isRollingBack}
                        title="Revert imported records using rollback snapshot"
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-danger-text bg-danger-bg hover:opacity-90 disabled:opacity-50 rounded-lg motion-safe:transition-opacity"
                      >
                        <RotateCcw className="w-3 h-3" />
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
      <SuperadminTablePagination
        page={page}
        pageSize={pageSize}
        totalItems={batches.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        itemLabel="migration batches"
      />
    </div>
  );
}
