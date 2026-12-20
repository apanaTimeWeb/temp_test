'use client';
// RESPONSIBILITY: Render tabular report records with pagination and detail inspection with Cyber-Luxury styling.

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import type { PlatformReportTableRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';
import { PLATFORM_STATUS_COLORS, PLATFORM_PAYMENT_STATUS_COLORS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/constants/SuperadminAnalyticsPlatformReportsConstants';
import { SuperadminAnalyticsPlatformReportsEmptyState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsEmptyState';

interface Props {
  records: PlatformReportTableRecord[];
  isLoading?: boolean;
  onSelectRecord: (record: PlatformReportTableRecord) => void;
  onResetFilters: () => void;
  totalCount?: number;
  currentPage?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSortChange?: (field: string) => void;
}

export function SuperadminAnalyticsPlatformReportsTable({
  records,
  isLoading,
  onSelectRecord,
  onResetFilters,
  totalCount,
  currentPage: controlledPage,
  pageSize: controlledPageSize,
  onPageChange,
  sortBy,
  sortOrder,
  onSortChange,
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_PLATFORM_REPORTS');
  const [internalPage, setInternalPage] = useState(1);

  const renderSortIcon = (field: string) => {
    if (sortBy !== field) return <ArrowUpDown size={12} aria-hidden="true" />;
    return sortOrder === 'asc' ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />;
  };
  const pageSize = controlledPageSize ?? 10;
  const currentPage = controlledPage ?? internalPage;
  const count = totalCount ?? records.length;
  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const pagedRecords = controlledPage ? records : records.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handlePageChange = (page: number) => {
    if (onPageChange) {
      onPageChange(page);
    } else {
      setInternalPage(page);
    }
  };

  if (records.length === 0 && !isLoading) {
    return <SuperadminAnalyticsPlatformReportsEmptyState onReset={onResetFilters} />;
  }

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
      <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-text-primary">
          {t('TABLE_TITLE', { count })}
        </h3>
        <span className="text-xs text-text-secondary tabular-nums">
          {t('TABLE_PAGE_OF', { current: currentPage, total: totalPages })}
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-xs" role="table">
          <thead className="bg-surface-zebra text-text-secondary uppercase text-xs tracking-wider border-b border-border whitespace-nowrap">
            <tr>
              <th scope="col" className="py-3 px-4 sticky start-0 z-10 bg-surface-zebra border-e border-border">
                <button type="button" onClick={() => onSortChange?.('libraryCode')} aria-label={t('SORT_BY_ARIA', { column: t('COL_CODE') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_CODE')}</span>{onSortChange && renderSortIcon('libraryCode')}
                </button>
              </th>
              <th scope="col" className="py-3 px-4">
                <button type="button" onClick={() => onSortChange?.('libraryName')} aria-label={t('SORT_BY_ARIA', { column: t('COL_LIBRARY') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_LIBRARY')}</span>{onSortChange && renderSortIcon('libraryName')}
                </button>
              </th>
              <th scope="col" className="py-3 px-4 text-center">{t('COL_BRANCHES')}</th>
              <th scope="col" className="py-3 px-4">{t('COL_LOCATION')}</th>
              <th scope="col" className="py-3 px-4">{t('COL_ADMIN')}</th>
              <th scope="col" className="py-3 px-4">{t('COL_PLAN')}</th>
              <th scope="col" className="py-3 px-4 text-center">
                <button type="button" onClick={() => onSortChange?.('status')} aria-label={t('SORT_BY_ARIA', { column: t('COL_STATUS') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_STATUS')}</span>{onSortChange && renderSortIcon('status')}
                </button>
              </th>
              <th scope="col" className="py-3 px-4 text-center">{t('COL_PAYMENT')}</th>
              <th scope="col" className="py-3 px-4">
                <button type="button" onClick={() => onSortChange?.('createdDate')} aria-label={t('SORT_BY_ARIA', { column: t('COL_ONBOARDED') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_ONBOARDED')}</span>{onSortChange && renderSortIcon('createdDate')}
                </button>
              </th>
              <th scope="col" className="py-3 px-4 text-right">{t('COL_ACTION')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && pagedRecords.length === 0 ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`} className="motion-safe:animate-pulse">
                  <td colSpan={10} className="py-3.5 px-4">
                    <div className="h-4 rounded bg-input w-full" />
                  </td>
                </tr>
              ))
            ) : (
              pagedRecords.map((r) => {
              const statusCfg = PLATFORM_STATUS_COLORS[r.status] ?? { bg: 'bg-input border-border', text: 'text-text-secondary' };
              const payCfg = PLATFORM_PAYMENT_STATUS_COLORS[r.paymentStatus] ?? { bg: 'bg-input border-border', text: 'text-text-secondary' };
              const maskedEmail = r.adminEmail ? r.adminEmail.replace(/^(.{2})(.*)(?=@)/, '$1***') : displayValue(null);

              return (
                <tr key={r.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="py-3 px-4 font-mono text-xs text-primary-text font-semibold sticky start-0 z-10 bg-card border-e border-border">{displayValue(r.libraryCode)}</td>
                  <td className="py-3 px-4 font-semibold text-text-primary">{displayValue(r.libraryName)}</td>
                  <td className="py-3 px-4 text-center font-bold text-text-primary tabular-nums">{r.branchCount}</td>
                  <td className="py-3 px-4 text-text-secondary">{displayValue(r.city)}, {displayValue(r.state)}</td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-text-primary">{displayValue(r.adminName)}</p>
                    <p className="text-xs text-text-secondary truncate max-w-36 font-mono">{maskedEmail}</p>
                  </td>
                  <td className="py-3 px-4 text-text-secondary">{displayValue(r.plan)}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusCfg.bg} ${statusCfg.text}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${payCfg.bg} ${payCfg.text}`}>
                      {r.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-text-secondary whitespace-nowrap">{displayValue(r.createdDate)}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectRecord(r)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-border bg-input text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 shadow-card"
                      aria-label={t('TABLE_VIEW_ARIA', { name: r.libraryName || r.id })}
                    >
                      <Eye size={12} aria-hidden="true" />
                      <span>{t('TABLE_VIEW')}</span>
                    </button>
                  </td>
                </tr>
              );
            })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="p-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-text-secondary bg-surface-zebra">
          <span className="tabular-nums">{t('TABLE_SHOWING', { from: (currentPage - 1) * pageSize + 1, to: Math.min(count, currentPage * pageSize), total: count })}</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
              className="p-1.5 rounded-lg border border-border bg-input text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              aria-label={t('TABLE_PREV_PAGE')}
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <span className="px-2 font-semibold text-text-primary tabular-nums">{currentPage}</span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
              className="p-1.5 rounded-lg border border-border bg-input text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              aria-label={t('TABLE_NEXT_PAGE')}
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
