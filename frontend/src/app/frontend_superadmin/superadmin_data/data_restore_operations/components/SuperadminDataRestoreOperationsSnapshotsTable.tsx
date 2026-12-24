'use client';

// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsSnapshotsTable.tsx
/**
 * @file SuperadminDataRestoreOperationsSnapshotsTable.tsx
 * @description Catalog table of backup snapshots (filter bar stays visible even at 0 rows).
 */

import React from 'react';
import {
  Search, Database, RotateCcw, ShieldAlert, CheckCircle, ShieldCheck, Copy, Layers, Building,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SuperadminDataRestoreOperationsEmptyState } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsEmptyState';
import SuperadminDataRestoreOperationsPagination from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsPagination';
import type { BackupSnapshotRecord } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/types/superadmin_data_restore_operations.types';
import {
  displayValue, formatBytes, formatTimestamp, formatShortHash,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/utils/superadmin_data_restore_operations_formatters';

interface SnapshotsTableProps {
  snapshots: BackupSnapshotRecord[];
  scopeFilter: string;
  onScopeFilterChange: (scope: string) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onSelectRestore: (snapshot: BackupSnapshotRecord) => void;
  onVerifyChecksum: (snapshotId: string) => void;
  isVerifyingChecksum?: boolean;
}

export function SuperadminDataRestoreOperationsSnapshotsTable({
  snapshots, scopeFilter, onScopeFilterChange, searchQuery, onSearchQueryChange,
  hasActiveFilters, onResetFilters, onSelectRestore, onVerifyChecksum, isVerifyingChecksum = false,
}: SnapshotsTableProps) {
  const t = useTranslations('SUPERADMIN_DATA_RESTORE_OPERATIONS');
  const [copiedHash, setCopiedHash] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);
  const copyTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);
  React.useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(snapshots.length / pageSize) - 1);
    if (page > maxPage) setPage(maxPage);
  }, [snapshots.length, page, pageSize]);

  const paginatedSnapshots = React.useMemo(
    () => snapshots.slice(page * pageSize, (page + 1) * pageSize),
    [snapshots, page, pageSize],
  );

  const handleCopyHash = (hash: string) => {
    if (!hash || typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedHash(null), 2000);
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">{t('table_title')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('table_subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap rounded-lg p-0.5 bg-surface border border-border text-xs font-medium">
            {(['ALL', 'FULL', 'INCREMENTAL', 'TENANT_ISOLATED'] as const).map((scope) => (
              <button
                key={scope}
                type="button"
                onClick={() => { onScopeFilterChange(scope); setPage(0); }}
                className={`px-3 py-1.5 min-h-11 rounded-md motion-safe:transition-colors cursor-pointer ${
                  scopeFilter === scope ? 'bg-card text-text-primary shadow-card font-semibold' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {scope === 'ALL' ? t('scope_all') : scope === 'FULL' ? t('scope_full') : scope === 'INCREMENTAL' ? t('scope_incremental') : t('scope_tenant')}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="restore-snapshots-search"
              name="search"
              maxLength={100}
              type="text"
              value={searchQuery}
              onChange={(e) => { onSearchQueryChange(e.target.value); setPage(0); }}
              placeholder={t('search_placeholder')}
              aria-label={t('search_aria')}
              className="min-h-11 pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            />
          </div>
        </div>
      </div>

      {snapshots.length === 0 ? (
        <SuperadminDataRestoreOperationsEmptyState hasActiveFilters={hasActiveFilters} onResetFilters={onResetFilters} />
      ) : (
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="whitespace-nowrap">
              <tr className="border-b border-border bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
                <th scope="col" className="py-3 px-4">{t('col_snapshot_id')}</th>
                <th scope="col" className="py-3 px-4">{t('col_scope')}</th>
                <th scope="col" className="py-3 px-4">{t('col_created')}</th>
                <th scope="col" className="py-3 px-4">{t('col_size')}</th>
                <th scope="col" className="py-3 px-4">{t('col_sha256')}</th>
                <th scope="col" className="py-3 px-4">{t('col_verification')}</th>
                <th scope="col" className="py-3 px-4 text-right">{t('col_actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {paginatedSnapshots.map((s) => (
                <tr key={s.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-info-text shrink-0" aria-hidden="true" />
                      <div>
                        <span className="font-semibold text-text-primary">{s.snapshotNumber}</span>
                        <span className="text-xs text-text-secondary block font-mono">{s.metadata.databaseVersion}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {s.scope === 'TENANT_ISOLATED' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-success-bg text-success-text">
                        <Building className="w-3 h-3" aria-hidden="true" />
                        {displayValue(s.tenantName)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-surface text-text-primary border border-border">
                        <Layers className="w-3 h-3" aria-hidden="true" />
                        {s.scope === 'FULL' ? t('scope_badge_full') : t('scope_incremental')}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-text-secondary">{formatTimestamp(s.createdAt)}</td>
                  <td className="py-3 px-4 font-mono text-text-primary tabular-nums">{formatBytes(s.sizeBytes)}</td>
                  <td className="py-3 px-4">
                    {s.sha256Checksum ? (
                      <div className="flex items-center gap-1 font-mono text-xs text-text-secondary">
                        <span>{formatShortHash(s.sha256Checksum)}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyHash(s.sha256Checksum)}
                          title={t('copy_sha_title')}
                          aria-label={t('copy_sha_aria')}
                          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                        >
                          <Copy className="w-3 h-3" aria-hidden="true" />
                        </button>
                        {copiedHash === s.sha256Checksum && <span className="text-xs text-success-text">{t('copied')}</span>}
                      </div>
                    ) : (
                      <span className="text-text-secondary">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {s.verificationStatus === 'VERIFIED' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-success-bg text-success-text">
                        <CheckCircle className="w-3 h-3" aria-hidden="true" />
                        {t('status_verified')}
                      </span>
                    ) : s.verificationStatus === 'FAILED' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-danger-bg text-danger-text">
                        <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                        {t('status_failed')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-warning-bg text-warning-text">
                        <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                        {t('status_untested')}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {s.verificationStatus !== 'VERIFIED' && (
                        <button
                          type="button"
                          onClick={() => onVerifyChecksum(s.id)}
                          disabled={isVerifyingChecksum}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-11 text-xs font-medium text-info-text bg-info-bg hover:opacity-90 disabled:opacity-50 rounded-lg motion-safe:transition-opacity cursor-pointer"
                        >
                          <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                          {t('action_verify_checksum')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectRestore(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-11 text-xs font-medium text-danger-text bg-danger-bg hover:opacity-90 rounded-lg motion-safe:transition-opacity cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        {t('action_restore')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <SuperadminDataRestoreOperationsPagination
        page={page}
        pageSize={pageSize}
        totalItems={snapshots.length}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => { setPageSize(nextSize); setPage(0); }}
      />
    </div>
  );
}
