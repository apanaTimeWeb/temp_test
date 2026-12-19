'use client';

import SuperadminDataExportManagementPagination from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementPagination';
// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementJobQueueTable.tsx
/**
 * @file SuperadminDataExportManagementJobQueueTable.tsx
 * @description Asynchronous Export Job Queue and Download Center with integrity verification.
 */

import React from 'react';
import {
  FileArchive,
  Download,
  Copy,
  Clock,
  CheckCircle2,
  XCircle,
  Building,
  GitBranch,
} from 'lucide-react';
import type { ExportJobRecord } from '@/app/frontend_superadmin/superadmin_data/data_export_management/types/superadmin_data_export_management.types';
import {
  formatBytes,
  formatTimestamp,
  formatShortHash,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/utils/superadmin_data_export_management_formatters';

interface JobQueueTableProps {
  jobs: ExportJobRecord[];
  filterScope: string;
  onFilterScopeChange: (scope: string) => void;
  filterStatus: string;
  onFilterStatusChange: (status: string) => void;
  onCancelJob: (id: string) => void;
}

export function SuperadminDataExportManagementJobQueueTable({
  jobs,
  filterScope,
  onFilterScopeChange,
  filterStatus,
  onFilterStatusChange,
  onCancelJob,
}: JobQueueTableProps) {
  const [copiedHash, setCopiedHash] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);
  const copyTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);

  const paginatedJobs = React.useMemo(() => {
    return jobs.slice(page * pageSize, (page + 1) * pageSize);
  }, [jobs, page, pageSize]);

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
          <h2 className="text-base font-semibold text-text-primary">
            Export Jobs & Download Center
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Monitor asynchronous data bundling jobs and download cryptographically signed archives.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Scope Filter */}
          <div className="inline-flex rounded-lg p-0.5 bg-surface border border-border text-xs font-medium">
            {(['ALL', 'TENANT', 'BRANCH'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { onFilterScopeChange(s); setPage(0); }}
                className={`px-3 py-1.5 rounded-md motion-safe:transition-colors ${
                  filterScope === s
                    ? 'bg-card text-text-primary shadow-card font-semibold'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {s === 'ALL' ? 'All Scopes' : s === 'TENANT' ? 'Tenant Only' : 'Branch Only'}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => { onFilterStatusChange(e.target.value); setPage(0); }}
            aria-label="Filter export jobs by status"
            className="px-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
          >
            <option value="ALL">All Statuses</option>
            <option value="READY">Ready for Download</option>
            <option value="PROCESSING">Processing</option>
            <option value="QUEUED">Queued</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <th scope="col" className="py-3 px-4">Job Reference</th>
              <th scope="col" className="py-3 px-4">Target Scope</th>
              <th scope="col" className="py-3 px-4">Format</th>
              <th scope="col" className="py-3 px-4">Status & Progress</th>
              <th scope="col" className="py-3 px-4">Size</th>
              <th scope="col" className="py-3 px-4">SHA-256 Checksum</th>
              <th scope="col" className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {paginatedJobs.map((job) => (
              <tr
                key={job.id}
                className="hover:bg-surface-hover motion-safe:transition-colors"
              >
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <FileArchive className="w-4 h-4 text-info-text shrink-0" aria-hidden="true" />
                    <div>
                      <span className="font-semibold text-text-primary font-mono">
                        {job.exportNumber}
                      </span>
                      <span className="text-xs text-text-secondary block">
                        {formatTimestamp(job.createdAt)}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="py-3 px-4">
                  <div className="space-y-0.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-surface text-text-primary border border-border">
                      {job.scope === 'TENANT' ? (
                        <>
                          <Building className="w-3 h-3 text-info-text" aria-hidden="true" />
                          {job.tenantName}
                        </>
                      ) : (
                        <>
                          <GitBranch className="w-3 h-3 text-purple-text" aria-hidden="true" />
                          {job.branchName ?? 'Branch'}
                        </>
                      )}
                    </span>
                    {job.scope === 'BRANCH' && (
                      <span className="text-xs text-text-secondary block pl-1">
                        Parent: {job.tenantName}
                      </span>
                    )}
                  </div>
                </td>

                <td className="py-3 px-4 font-mono text-xs text-text-secondary">
                  {job.format}
                </td>

                <td className="py-3 px-4">
                  {job.status === 'READY' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-success-bg text-success-text">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      Ready
                    </span>
                  )}
                  {job.status === 'PROCESSING' && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-info-text font-medium">
                        <Clock className="w-3 h-3 motion-safe:animate-spin" aria-hidden="true" />
                        <span>Packaging ({job.progressPercent}%)</span>
                      </div>
                      <div className="w-24 h-1.5 bg-surface rounded-full overflow-hidden">
                        <div
                          className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(job.progressPercent)))} bg-primary rounded-full motion-safe:transition-all motion-safe:duration-300`}
                        />
                      </div>
                    </div>
                  )}
                  {job.status === 'QUEUED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-surface text-text-secondary border border-border">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      Queued
                    </span>
                  )}
                  {job.status === 'FAILED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-danger-bg text-danger-text">
                      <XCircle className="w-3 h-3" aria-hidden="true" />
                      Failed
                    </span>
                  )}
                  {job.status === 'CANCELLED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-surface text-text-secondary border border-border">
                      <XCircle className="w-3 h-3" aria-hidden="true" />
                      Cancelled
                    </span>
                  )}
                </td>

                <td className="py-3 px-4 font-mono text-text-primary tabular-nums">
                  {formatBytes(job.sizeBytes)}
                </td>

                <td className="py-3 px-4">
                  {job.sha256Checksum ? (
                    <div className="flex items-center gap-1 font-mono text-xs text-text-secondary">
                      <span>{formatShortHash(job.sha256Checksum)}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyHash(job.sha256Checksum!)}
                        title="Copy SHA-256"
                        aria-label="Copy SHA-256 checksum"
                        className="p-1 hover:text-text-primary motion-safe:transition-colors"
                      >
                        <Copy className="w-3 h-3" aria-hidden="true" />
                      </button>
                      {copiedHash === job.sha256Checksum && (
                        <span className="text-xs text-success-text">Copied</span>
                      )}
                    </div>
                  ) : (
                    <span className="text-text-secondary">—</span>
                  )}
                </td>

                <td className="py-3 px-4 text-right">
                  {job.status === 'READY' && job.downloadUrl ? (
                    <a
                      href={job.downloadUrl}
                      download
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-success-text bg-success-bg hover:opacity-90 rounded-lg motion-safe:transition-opacity"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      Download
                    </a>
                  ) : job.status === 'PROCESSING' || job.status === 'QUEUED' ? (
                    <button
                      type="button"
                      onClick={() => onCancelJob(job.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-text-secondary hover:text-danger-text motion-safe:transition-colors cursor-pointer"
                    >
                      <XCircle className="w-3 h-3" aria-hidden="true" />
                      Cancel
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SuperadminDataExportManagementPagination
        page={page}
        pageSize={pageSize}
        totalItems={jobs.length}
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(0);
        }}
        itemLabel="export jobs"
      />
    </div>
  );
}
