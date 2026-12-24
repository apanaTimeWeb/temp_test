'use client';
// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionArchiveCatalog.tsx
/** @file SuperadminDataArchiveRetentionArchiveCatalog.tsx - Archive Catalog with all 5 entity & 3 tier filters always visible. */
import React, { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Archive, RotateCcw, Shield, Building, HardDrive, Lock } from 'lucide-react';
import SuperadminDataArchiveRetentionPagination from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionPagination';
import { SuperadminDataArchiveRetentionEmptyState } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionEmptyState';
import type { ArchivedRecordItem } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';
import { formatBytes, formatTimestamp } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/superadmin_data_archive_retention_formatters';

interface ArchiveCatalogProps {
  records: ArchivedRecordItem[];
  filterEntityType: string;
  onFilterEntityTypeChange: (type: string) => void;
  filterTier: string;
  onFilterTierChange: (tier: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onRequestUnarchive: (item: ArchivedRecordItem) => void;
  isUnarchiving: boolean;
  onRequestToggleHold: (item: ArchivedRecordItem) => void;
  isTogglingHold: boolean;
}

export function SuperadminDataArchiveRetentionArchiveCatalog({
  records, filterEntityType, onFilterEntityTypeChange, filterTier, onFilterTierChange,
  hasActiveFilters, onResetFilters, onRequestUnarchive, isUnarchiving, onRequestToggleHold, isTogglingHold,
}: ArchiveCatalogProps) {
  const t = useTranslations('SUPERADMIN_DATA_ARCHIVE_RETENTION');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const totalPages = Math.max(1, Math.ceil(records.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const paginatedRecords = useMemo(() => records.slice(safePage * pageSize, (safePage + 1) * pageSize), [records, safePage, pageSize]);

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">{t('cat_title')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('cat_subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            id="archive-catalog-entity-filter"
            name="entityType"
            aria-label={t('cat_filter_entity_aria')}
            value={filterEntityType}
            onChange={(e) => { onFilterEntityTypeChange(e.target.value); setPage(0); }}
            className="min-h-11 px-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring cursor-pointer"
          >
            <option value="ALL">{t('cat_filter_entity_all')}</option>
            <option value="SECURITY_AUDIT_TRAILS">{t('entity_SECURITY_AUDIT_TRAILS')}</option>
            <option value="CLOSED_PATRONS">{t('entity_CLOSED_PATRONS')}</option>
            <option value="EXPIRED_CIRCULATION_LOGS">{t('entity_EXPIRED_CIRCULATION_LOGS')}</option>
            <option value="INACTIVE_FINANCIAL_INVOICES">{t('entity_INACTIVE_FINANCIAL_INVOICES')}</option>
            <option value="ARCHIVED_SEAT_LOGS">{t('entity_ARCHIVED_SEAT_LOGS')}</option>
          </select>

          <select
            id="archive-catalog-tier-filter"
            name="storageTier"
            aria-label={t('cat_filter_tier_aria')}
            value={filterTier}
            onChange={(e) => { onFilterTierChange(e.target.value); setPage(0); }}
            className="min-h-11 px-3 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring cursor-pointer"
          >
            <option value="ALL">{t('cat_filter_tier_all')}</option>
            <option value="HOT_POSTGRES">{t('tier_HOT_POSTGRES')}</option>
            <option value="WARM_S3_STANDARD">{t('tier_WARM_S3_STANDARD')}</option>
            <option value="COLD_GLACIER_VAULT">{t('tier_COLD_GLACIER_VAULT')}</option>
          </select>
        </div>
      </div>

      {records.length === 0 ? (
        <SuperadminDataArchiveRetentionEmptyState hasActiveFilters={hasActiveFilters} onResetFilters={onResetFilters} />
      ) : (
        <>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="whitespace-nowrap">
                <tr className="border-b border-border bg-surface text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  <th scope="col" className="py-3 px-4">{t('col_record_id')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_tenant')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_summary')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_tier')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_size')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_archived_at')}</th>
                  <th scope="col" className="py-3 px-4">{t('col_hold')}</th>
                  <th scope="col" className="py-3 px-4 text-right">{t('col_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {paginatedRecords.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Archive className="w-4 h-4 text-info-text shrink-0" aria-hidden="true" />
                        <div>
                          <span className="font-semibold text-text-primary font-mono text-xs">{item.recordIdentifier}</span>
                          <span className="text-xs text-text-secondary block font-mono">{t('cat_orig_prefix', { time: formatTimestamp(item.originalCreatedAt) })}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-surface text-text-primary border border-border">
                        <Building className="w-3 h-3 text-info-text" aria-hidden="true" />{item.tenantName}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="space-y-0.5 max-w-xs">
                        <span className="font-semibold text-text-primary text-xs">{t(`entity_${item.entityType}`)}</span>
                        <p className="text-text-secondary text-xs truncate">{item.summary}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-text-secondary">
                      <span className="inline-flex items-center gap-1"><HardDrive className="w-3 h-3 text-text-secondary" aria-hidden="true" />{item.storageTier}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-text-primary tabular-nums">{formatBytes(item.sizeBytes)}</td>
                    <td className="py-3 px-4 text-text-secondary">{formatTimestamp(item.archivedAt)}</td>
                    <td className="py-3 px-4">
                      {item.isLegalHold ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-border">
                          <Lock className="w-3 h-3" aria-hidden="true" />{t('hold_active')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-surface text-text-secondary border border-border">
                          {t('hold_standard')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onRequestToggleHold(item)}
                          disabled={isTogglingHold}
                          className="min-h-11 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors cursor-pointer"
                        >
                          <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                          {item.isLegalHold ? t('action_release_hold') : t('action_apply_hold')}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestUnarchive(item)}
                          disabled={isUnarchiving || item.isLegalHold}
                          title={item.isLegalHold ? t('action_unarchive_blocked') : t('action_unarchive_title')}
                          className="min-h-11 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-info-text bg-info-bg hover:opacity-90 border border-border rounded-lg disabled:opacity-40 motion-safe:transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('action_unarchive')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SuperadminDataArchiveRetentionPagination
            page={safePage}
            pageSize={pageSize}
            totalItems={records.length}
            onPageChange={setPage}
            onPageSizeChange={(next) => { setPageSize(next); setPage(0); }}
          />
        </>
      )}
    </div>
  );
}
