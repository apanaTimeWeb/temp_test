'use client';
// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementJobQueueTable.tsx
/** @file SuperadminDataExportManagementJobQueueTable.tsx - Export Job Queue & authenticated download center. */
import React from 'react';
import { useTranslations } from 'next-intl';
import { FileArchive, Download, Copy, Clock, CheckCircle2, XCircle, Building, GitBranch } from 'lucide-react';
import SuperadminDataExportManagementPagination from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementPagination';
import { SuperadminDataExportManagementEmptyState } from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementEmptyState';
import type { ExportJobRecord } from '@/app/frontend_superadmin/superadmin_data/data_export_management/types/superadmin_data_export_management.types';
import { formatBytes, formatTimestamp, formatShortHash } from '@/app/frontend_superadmin/superadmin_data/data_export_management/utils/superadmin_data_export_management_formatters';

interface JobQueueTableProps {
  jobs: ExportJobRecord[];
  filterScope: string;
  onFilterScopeChange: (scope: string) => void;
  filterStatus: string;
  onFilterStatusChange: (status: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onCancelJob: (id: string) => void;
  downloadingJobId: string | null;
  onDownloadJob: (id: string, exportNumber: string, format: string, downloadFileName?: string | null) => void;
}

export function SuperadminDataExportManagementJobQueueTable({
  jobs, filterScope, onFilterScopeChange, filterStatus, onFilterStatusChange,
  hasActiveFilters, onResetFilters, onCancelJob, downloadingJobId, onDownloadJob,
}: JobQueueTableProps) {
  const t = useTranslations('SUPERADMIN_DATA_EXPORT_MANAGEMENT');
  const [copiedHash, setCopiedHash] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);
  const copyTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);
  const totalPages = Math.max(1, Math.ceil(jobs.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const paginatedJobs = React.useMemo(() => jobs.slice(safePage * pageSize, (safePage + 1) * pageSize), [jobs, safePage, pageSize]);

  const handleCopyHash = (hash: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(hash);
      setCopiedHash(hash);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedHash(null), 2000);
    }
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">{t('table_title')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('table_subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg p-0.5 bg-surface border border-border text-xs font-medium">
            {(['ALL', 'TENANT', 'BRANCH'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { onFilterScopeChange(s); setPage(0); }}
                className={`min-h-11 px-3 py-1.5 rounded-md motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  filterScope === s ? 'bg-card text-text-primary shadow-card font-semibold' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {s === 'ALL' ? t('filter_scope_all') : s === 'TENANT' ? t('filter_scope_tenant') : t('filter_scope_branch')}
              </button>
            ))}
          </div>

          <select
            id="export-filter-status"
            name="status"
            value={filterStatus}
            onChange={(e) => { onFilterStatusChange(e.target.value); setPage(0); }}
            aria-label={t('filter_status_aria')}
            className="min-h-11 px-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring cursor-pointer"
          >
            <option value="ALL">{t('filter_status_all')}</option>
            <option value="READY">{t('filter_status_ready')}</option>
            <option value="PROCESSING">{t('filter_status_processing')}</option>
            <option value="QUEUED">{t('filter_status_queued')}</option>
            <option value="CANCELLED">{t('filter_status_cancelled')}</option>
            <option value="FAILED">{t('filter_status_failed')}</option>
          </select>
        </div>
      </div>

      {jobs.length === 0 ? (
        <SuperadminDataExportManagementEmptyState hasActiveFilters={hasActiveFilters} onResetFilters={onResetFilters} />
      ) : (
        <>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="whitespace-nowrap">
                <tr className="border-b border-border bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  <th scope="col" className="py-3 px-4">{t('col_job_ref')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_target_scope')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_format')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_status')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_size')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_checksum')}</th>
                  <th scope="col" className="py-3 px-4 text-right">{t('col_action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {paginatedJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <FileArchive className="w-4 h-4 text-info-text shrink-0" aria-hidden="true" />
                        <div>
                          <span className="font-semibold text-text-primary font-mono">{job.exportNumber}</span>
                          <span className="text-xs text-text-secondary block">{formatTimestamp(job.createdAt)}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-surface text-text-primary border border-border">
                          {job.scope === 'TENANT' ? (
                            <><Building className="w-3 h-3 text-info-text" aria-hidden="true" />{job.tenantName}</>
                          ) : (
                            <><GitBranch className="w-3 h-3 text-purple-text" aria-hidden="true" />{job.branchName ?? t('label_branch_fallback')}</>
                          )}
                        </span>
                        {job.scope === 'BRANCH' && (
                          <span className="text-xs text-text-secondary block pl-1">{t('label_parent_prefix', { name: job.tenantName })}</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono text-xs text-text-secondary">{job.format}</td>

                    <td className="py-3 px-4">
                      {job.status === 'READY' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-success-bg text-success-text">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />{t('status_ready')}
                        </span>
                      )}
                      {job.status === 'PROCESSING' && (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-xs text-info-text font-medium">
                            <Clock className="w-3 h-3 motion-safe:animate-spin" aria-hidden="true" />
                            <span>{t('status_packaging', { percent: job.progressPercent })}</span>
                          </div>
                          <div className="w-24 h-1.5 bg-surface rounded-full overflow-hidden">
                            <div
                              role="progressbar"
                              aria-valuenow={Math.max(0, Math.min(100, Math.round(job.progressPercent)))}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              style={{ width: `${Math.max(0, Math.min(100, Math.round(job.progressPercent)))}%` }}
                              className="h-full bg-primary rounded-full motion-safe:transition-all motion-safe:duration-300"
                            />
                          </div>
                        </div>
                      )}
                      {job.status === 'QUEUED' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-surface text-text-secondary border border-border">
                          <Clock className="w-3 h-3" aria-hidden="true" />{t('status_queued')}
                        </span>
                      )}
                      {job.status === 'FAILED' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-danger-bg text-danger-text">
                          <XCircle className="w-3 h-3" aria-hidden="true" />{t('status_failed')}
                        </span>
                      )}
                      {job.status === 'CANCELLED' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-surface text-text-secondary border border-border">
                          <XCircle className="w-3 h-3" aria-hidden="true" />{t('status_cancelled')}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 font-mono text-text-primary tabular-nums">{formatBytes(job.sizeBytes)}</td>

                    <td className="py-3 px-4">
                      {job.sha256Checksum ? (
                        <div className="flex items-center gap-1 font-mono text-xs text-text-secondary">
                          <span>{formatShortHash(job.sha256Checksum)}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyHash(job.sha256Checksum!)}
                            title={t('action_copy_checksum')}
                            aria-label={t('action_copy_checksum')}
                            className="min-h-11 min-w-11 inline-flex items-center justify-center hover:text-text-primary motion-safe:transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          {copiedHash === job.sha256Checksum && <span className="text-xs text-success-text">{t('action_copied')}</span>}
                        </div>
                      ) : (
                        <span className="text-text-secondary">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {job.status === 'READY' ? (
                        <button
                          type="button"
                          disabled={downloadingJobId === job.id}
                          onClick={() => onDownloadJob(job.id, job.exportNumber, job.format, job.downloadFileName)}
                          data-testid={`superadmin_data_export_management-download-${job.id}`}
                          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-success-text bg-success-bg hover:opacity-90 disabled:opacity-60 rounded-lg motion-safe:transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          {downloadingJobId === job.id ? t('action_downloading') : t('action_download')}
                        </button>
                      ) : job.status === 'PROCESSING' || job.status === 'QUEUED' ? (
                        <button
                          type="button"
                          onClick={() => onCancelJob(job.id)}
                          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-danger-text motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('action_cancel')}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SuperadminDataExportManagementPagination
            page={safePage}
            pageSize={pageSize}
            totalItems={jobs.length}
            onPageChange={setPage}
            onPageSizeChange={(next) => { setPageSize(next); setPage(0); }}
          />
        </>
      )}
    </div>
  );
}
