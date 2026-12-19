// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionArchiveCatalog.tsx
'use client';

/**
 * @file SuperadminDataArchiveRetentionArchiveCatalog.tsx
 * @description Cold Storage Data Archive Catalog & Legal Hold Overrides (Feature 7).
 */

import React, { useState, useMemo } from 'react';
import SuperadminDataArchiveRetentionPagination from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionPagination';
import {
  Archive,
  RotateCcw,
  Shield,
  Building,
  HardDrive,
  Lock,
} from 'lucide-react';
import type { ArchivedRecordItem } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';
import {
  formatBytes,
  formatTimestamp,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/superadmin_data_archive_retention_formatters';

interface ArchiveCatalogProps {
  records: ArchivedRecordItem[];
  filterEntityType: string;
  onFilterEntityTypeChange: (type: string) => void;
  filterTier: string;
  onFilterTierChange: (tier: string) => void;
  onUnarchive: (id: string) => void;
  isUnarchiving: boolean;
  onToggleLegalHold: (id: string) => void;
  isTogglingHold: boolean;
}

export function SuperadminDataArchiveRetentionArchiveCatalog({
  records,
  filterEntityType,
  onFilterEntityTypeChange,
  filterTier,
  onFilterTierChange,
  onUnarchive,
  isUnarchiving,
  onToggleLegalHold,
  isTogglingHold,
}: ArchiveCatalogProps) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const paginatedRecords = useMemo(() => {
    return records.slice(page * pageSize, (page + 1) * pageSize);
  }, [records, page, pageSize]);
  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">
            Cold Storage Data Archive Catalog (Feature 7)
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Search, unarchive, or apply statutory legal holds on cold-archived library records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Entity Filter */}
          <select
            aria-label="Filter archived records by entity type"
            value={filterEntityType}
            onChange={(e) => { onFilterEntityTypeChange(e.target.value); setPage(0); }}
            className="px-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring"
          >
            <option value="ALL">All Archived Types</option>
            <option value="CLOSED_PATRONS">Closed Patrons</option>
            <option value="EXPIRED_CIRCULATION_LOGS">Expired Circulations</option>
            <option value="ARCHIVED_SEAT_LOGS">Archived Seat & Shift Logs</option>
          </select>

          {/* Storage Tier Filter */}
          <select
            aria-label="Filter archived records by storage tier"
            value={filterTier}
            onChange={(e) => { onFilterTierChange(e.target.value); setPage(0); }}
            className="px-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring"
          >
            <option value="ALL">All Storage Tiers</option>
            <option value="COLD_GLACIER_VAULT">Cold Glacier Vault</option>
            <option value="WARM_S3_STANDARD">Warm S3 Standard</option>
          </select>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
              <th scope="col" className="py-3 px-4">Archive Record ID</th>
              <th scope="col" className="py-3 px-4">Tenant Scope</th>
              <th scope="col" className="py-3 px-4">Entity & Summary</th>
              <th scope="col" className="py-3 px-4">Storage Tier</th>
              <th scope="col" className="py-3 px-4">Size</th>
              <th scope="col" className="py-3 px-4">Archived At</th>
              <th scope="col" className="py-3 px-4">Legal Hold Status</th>
              <th scope="col" className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {paginatedRecords.map((item) => (
              <tr
                key={item.id}
                className="hover:bg-surface-hover motion-safe:transition-colors"
              >
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <Archive className="w-4 h-4 text-info-text shrink-0" aria-hidden="true" />
                    <div>
                      <span className="font-semibold text-text-primary font-mono text-xs">
                        {item.recordIdentifier}
                      </span>
                      <span className="text-xs text-text-secondary block font-mono">
                        Orig: {formatTimestamp(item.originalCreatedAt)}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-surface text-text-primary border border-border">
                    <Building className="w-3 h-3 text-info-text" aria-hidden="true" />
                    {item.tenantName}
                  </span>
                </td>

                <td className="py-3 px-4">
                  <div className="space-y-0.5 max-w-xs">
                    <span className="font-semibold text-text-primary text-xs">
                      {item.entityType}
                    </span>
                    <p className="text-text-secondary text-xs truncate">
                      {item.summary}
                    </p>
                  </div>
                </td>

                <td className="py-3 px-4 font-mono text-xs text-text-secondary">
                  <span className="inline-flex items-center gap-1">
                    <HardDrive className="w-3 h-3 text-text-secondary" aria-hidden="true" />
                    {item.storageTier}
                  </span>
                </td>

                <td className="py-3 px-4 font-mono text-text-primary tabular-nums">
                  {formatBytes(item.sizeBytes)}
                </td>

                <td className="py-3 px-4 text-text-secondary">
                  {formatTimestamp(item.archivedAt)}
                </td>

                <td className="py-3 px-4">
                  {item.isLegalHold ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-border">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      Legal Hold Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-surface text-text-secondary border border-border">
                      Standard
                    </span>
                  )}
                </td>

                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleLegalHold(item.id)}
                      disabled={isTogglingHold}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors cursor-pointer"
                    >
                      <Shield className="w-3 h-3" aria-hidden="true" />
                      {item.isLegalHold ? 'Release Hold' : 'Apply Hold'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUnarchive(item.id)}
                      disabled={isUnarchiving || item.isLegalHold}
                      title={item.isLegalHold ? 'Cannot unarchive while under legal hold' : 'Restore record to hot database'}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-info-text bg-info-bg hover:opacity-90 border border-border rounded-lg disabled:opacity-40 motion-safe:transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      Unarchive
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SuperadminDataArchiveRetentionPagination
        page={page}
        pageSize={pageSize}
        totalItems={records.length}
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(0);
        }}
        itemLabel="archive records"
      />
    </div>
  );
}
