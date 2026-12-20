'use client';
// RESPONSIBILITY: Render tabular resource usage records focusing on essential metrics with Cyber-Luxury styling.

import React from 'react';
import { Eye, ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import type { UsageReportTableRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';
import { formatUsageNumber, formatStorageSize } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/utils/SuperadminAnalyticsUsageReportsFormatters';
import { SuperadminAnalyticsUsageReportsEmptyState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/components/SuperadminAnalyticsUsageReportsEmptyState';

interface Props {
  records: UsageReportTableRecord[];
  isLoading: boolean;
  selectedRecord: UsageReportTableRecord | null;
  onSelectRecord: (record: UsageReportTableRecord) => void;
  totalCount: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSortChange?: (column: string) => void;
  onResetFilters?: () => void;
}

export function SuperadminAnalyticsUsageReportsTable({
  records,
  isLoading,
  selectedRecord,
  onSelectRecord,
  totalCount,
  currentPage,
  pageSize,
  onPageChange,
  sortBy,
  sortOrder,
  onSortChange,
  onResetFilters,
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_USAGE_REPORTS');
  const locale = useLocale();
  if (records.length === 0 && !isLoading) {
    return <SuperadminAnalyticsUsageReportsEmptyState onReset={onResetFilters} />;
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const renderSortIcon = (col: string) => {
    if (sortBy !== col) return <ArrowUpDown size={12} aria-hidden="true" className="opacity-50" />;
    return sortOrder === 'asc' ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />;
  };
  const getAriaSort = (col: string): 'ascending' | 'descending' | 'none' =>
    sortBy === col ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none';

  return (
    <div
      className="rounded-2xl border border-border bg-card overflow-hidden shadow-card"
      data-testid="usage-reports-table-container"
    >
      {/* ── Table Header Banner ── */}
      <div className="p-4 sm:p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface-zebra">
        <div>
          <h3 className="text-sm font-bold text-text-primary tracking-tight flex flex-wrap items-center gap-2">
            <span>{t('TABLE_TITLE')}</span>
            <span className="px-2 py-0.5 rounded-full bg-success-bg border border-border text-success-text font-mono text-xs font-semibold tabular-nums">
              {t('TABLE_ACCOUNTS_COUNT', { count: totalCount })}
            </span>
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">{t('TABLE_SUBTITLE')}</p>
        </div>
        <span className="text-xs text-text-secondary font-medium tabular-nums">
          {t('TABLE_PAGE_OF', { current: currentPage, total: totalPages })}
        </span>
      </div>

      {/* ── Focused Essential Columns Table ── */}
      <div className="w-full overflow-x-auto scrollbar-thin">
        <table className="w-full text-left text-xs" data-testid="usage-reports-table">
          <thead className="whitespace-nowrap">
            <tr className="bg-surface-zebra text-text-secondary uppercase text-xs tracking-wider border-b border-border font-bold">
              <th scope="col" className="py-3.5 px-4" aria-sort={getAriaSort('libraryName')}>
                {onSortChange ? (
                  <button
                    type="button"
                    onClick={() => onSortChange('libraryName')}
                    aria-label={t('SORT_BY_ARIA', { column: t('COL_LIBRARY_BRANCH') })}
                    className="inline-flex items-center gap-1 uppercase hover:text-text-primary cursor-pointer"
                  >
                    <span>{t('COL_LIBRARY_BRANCH')}</span>
                    {renderSortIcon('libraryName')}
                  </button>
                ) : (
                  t('COL_LIBRARY_BRANCH')
                )}
              </th>
              <th scope="col" className="py-3.5 px-4">{t('COL_PLAN')}</th>
              <th scope="col" className="py-3.5 px-4 text-center">{t('COL_STATUS')}</th>
              <th scope="col" className="py-3.5 px-4 text-right" aria-sort={getAriaSort('membersCount')}>
                {onSortChange ? (
                  <button
                    type="button"
                    onClick={() => onSortChange('membersCount')}
                    aria-label={t('SORT_BY_ARIA', { column: t('COL_MEMBERS') })}
                    className="inline-flex items-center gap-1 uppercase hover:text-text-primary cursor-pointer ml-auto"
                  >
                    <span>{t('COL_MEMBERS')}</span>
                    {renderSortIcon('membersCount')}
                  </button>
                ) : (
                  t('COL_MEMBERS')
                )}
              </th>
              <th scope="col" className="py-3.5 px-4 text-right" aria-sort={getAriaSort('storageMb')}>
                {onSortChange ? (
                  <button
                    type="button"
                    onClick={() => onSortChange('storageMb')}
                    aria-label={t('SORT_BY_ARIA', { column: t('COL_STORAGE') })}
                    className="inline-flex items-center gap-1 uppercase hover:text-text-primary cursor-pointer ml-auto"
                  >
                    <span>{t('COL_STORAGE')}</span>
                    {renderSortIcon('storageMb')}
                  </button>
                ) : (
                  t('COL_STORAGE')
                )}
              </th>
              <th scope="col" className="py-3.5 px-4 text-right">{t('COL_ACTION')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && records.length === 0 ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`} className="motion-safe:animate-pulse">
                  <td colSpan={6} className="py-4 px-4">
                    <div className="h-4 rounded bg-input w-full" />
                  </td>
                </tr>
              ))
            ) : (
              records.map((r) => {
              const isSelected = selectedRecord?.id === r.id;

              return (
                <tr
                  key={r.id}
                  className={`hover:bg-surface-hover motion-safe:transition-colors ${
                    isSelected ? 'bg-surface-highlight' : ''
                  }`}
                >
                  {/* Library & Branch */}
                  <td className="py-3.5 px-4">
                    <div>
                      <p className="font-bold text-text-primary leading-tight truncate max-w-44" title={displayValue(r.libraryName)}>{displayValue(r.libraryName)}</p>
                      <p className="text-xs text-text-secondary flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono text-success-text font-semibold">{displayValue(r.libraryCode)}</span>
                        <span>•</span>
                        <span className="truncate max-w-36" title={displayValue(r.branchName)}>{displayValue(r.branchName)}</span>
                      </p>
                    </div>
                  </td>

                  {/* Plan */}
                  <td className="py-3.5 px-4">
                    <span className="font-medium text-text-primary">{displayValue(r.plan)}</span>
                  </td>

                  {/* Operating Status */}
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border shadow-card ${
                        r.status === 'ACTIVE'
                          ? 'bg-success-bg text-success-text border-border'
                          : r.status === 'SUSPENDED'
                          ? 'bg-danger-bg text-danger-text border-border'
                          : 'bg-warning-bg text-warning-text border-border'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>

                  {/* Members */}
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-text-primary text-xs whitespace-nowrap">
                    {formatUsageNumber(r.membersCount, locale)}
                  </td>

                  {/* Storage */}
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-purple-text text-xs whitespace-nowrap">
                    {formatStorageSize(r.storageMb)}
                  </td>

                  {/* Action: View full telemetry in popup */}
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onSelectRecord(r)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-border bg-input hover:bg-surface-hover text-text-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
                      title={t('TABLE_VIEW_TITLE')}
                    >
                      <Eye size={13} aria-hidden="true" />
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

      {/* ── Table Footer & Pagination ── */}
      <div className="p-3.5 border-t border-border bg-surface-zebra flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary">
        <div className="tabular-nums">
          {t('TABLE_SHOWING', { shown: records.length, total: totalCount })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="p-1.5 rounded-xl border border-border bg-input hover:bg-surface-hover text-text-primary disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-all"
            aria-label={t('TABLE_PREV_PAGE')}
          >
            <ChevronLeft size={14} aria-hidden="true" />
          </button>
          <span className="px-2.5 py-1 rounded-lg bg-primary-subtle border border-border font-bold font-mono tabular-nums text-primary-text text-xs">
            {currentPage}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
            className="p-1.5 rounded-xl border border-border bg-input hover:bg-surface-hover text-text-primary disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-all"
            aria-label={t('TABLE_NEXT_PAGE')}
          >
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
