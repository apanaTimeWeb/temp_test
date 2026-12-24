'use client';
// RESPONSIBILITY: Render tabular billing invoice records focusing on essential metrics with Cyber-Luxury styling.

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import type { BillingReportTableRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';
import { BILLING_PAYMENT_STATUS_COLORS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/constants/SuperadminAnalyticsBillingReportsConstants';
import { formatBillingCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/utils/SuperadminAnalyticsBillingReportsFormatters';
import { SuperadminAnalyticsBillingReportsEmptyState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsEmptyState';

interface Props {
  records: BillingReportTableRecord[];
  currency?: string;
  isLoading?: boolean;
  selectedRecord?: BillingReportTableRecord | null;
  onSelectRecord: (record: BillingReportTableRecord) => void;
  onResetFilters?: () => void;
  totalCount?: number;
  currentPage?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSortChange?: (field: string) => void;
}

export function SuperadminAnalyticsBillingReportsTable({
  records,
  currency = 'INR',
  isLoading,
  selectedRecord,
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
  const t = useTranslations('SUPERADMIN_ANALYTICS_BILLING_REPORTS');
  const locale = useLocale();
  const [internalPage, setInternalPage] = useState(1);

  const renderSortIcon = (field: string) => {
    if (sortBy !== field) return <ArrowUpDown size={12} aria-hidden="true" />;
    return sortOrder === 'asc' ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />;
  };
  const getAriaSort = (field: string): 'ascending' | 'descending' | 'none' => {
    if (sortBy !== field) return 'none';
    return sortOrder === 'asc' ? 'ascending' : 'descending';
  };
  const localizeStatus = (status: string): string => {
    const key = `PAYMENT_STATUS_${status.toUpperCase()}`;
    return ['PAID', 'PENDING', 'FAILED', 'REFUNDED', 'OVERDUE'].includes(status.toUpperCase()) ? t(key) : status;
  };
  const localizeCycle = (cycle: string): string => {
    const key = `CYCLE_${cycle.toUpperCase()}`;
    return ['MONTHLY', 'QUARTERLY', 'YEARLY'].includes(cycle.toUpperCase()) ? t(key) : cycle;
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
    return <SuperadminAnalyticsBillingReportsEmptyState onReset={onResetFilters} />;
  }

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
      {/* ── Table Header Banner ── */}
      <div className="p-4 sm:p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface-zebra">
        <div>
          <h3 className="text-sm font-bold text-text-primary tracking-tight flex items-center gap-2">
            <span>{t('TABLE_TITLE')}</span>
            <span className="px-2 py-0.5 rounded-full bg-primary-subtle border border-border text-primary-text font-mono text-xs font-semibold tabular-nums">
              {t('TABLE_RECORDS_COUNT', { count })}
            </span>
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">{t('TABLE_SUBTITLE')}</p>
        </div>
        <span className="text-xs text-text-secondary font-medium tabular-nums">
          {t('TABLE_PAGE_OF', { current: currentPage, total: totalPages })}
        </span>
      </div>

      {/* ── Mobile Card-Stack View (<768px) ── */}
      <div className="md:hidden divide-y divide-border" data-testid="billing-reports-mobile-cards">
        {isLoading && pagedRecords.length === 0 ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={`mob-skeleton-${idx}`} className="p-4 space-y-2 motion-safe:animate-pulse">
              <div className="h-4 w-32 rounded bg-skeleton-base" />
              <div className="h-4 w-48 rounded bg-skeleton-base" />
            </div>
          ))
        ) : (
          pagedRecords.map((r) => {
            const statusCfg = BILLING_PAYMENT_STATUS_COLORS[r.paymentStatus] ?? { bg: 'bg-input border-border', text: 'text-text-secondary' };
            return (
              <div key={`mob-${r.id}`} className="p-4 space-y-2.5 bg-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-primary-text font-bold truncate">{displayValue(r.invoiceNumber)}</p>
                    <p className="font-bold text-sm text-text-primary truncate">{displayValue(r.libraryName)}</p>
                    <p className="text-xs text-text-secondary truncate">{displayValue(r.branchName)}</p>
                  </div>
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border shrink-0 ${statusCfg.bg} ${statusCfg.text}`}>
                    {localizeStatus(r.paymentStatus)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-secondary">{displayValue(r.planName)} · {localizeCycle(r.billingCycle)}</span>
                  <span className="font-mono font-bold text-success-text tabular-nums">{formatBillingCurrency(r.amountMinor, currency, locale)}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-xs text-text-secondary">{displayValue(r.invoiceDate)}</span>
                  <button
                    type="button"
                    onClick={() => onSelectRecord(r)}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl text-xs font-semibold border border-border bg-input hover:bg-surface-hover text-text-primary cursor-pointer"
                    aria-label={t('TABLE_VIEW_ARIA', { invoice: r.invoiceNumber || r.id })}
                  >
                    <Eye size={14} aria-hidden="true" />
                    <span>{t('TABLE_VIEW')}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ── Focused Essential Columns Table (>=768px) ── */}
      <div className="hidden md:block w-full overflow-x-auto scrollbar-thin">
        <table className="w-full text-left text-xs" role="table">
          <thead className="bg-surface-zebra text-text-secondary uppercase text-xs tracking-wider border-b border-border font-bold whitespace-nowrap">
            <tr>
              <th scope="col" aria-sort={getAriaSort('invoiceNumber')} className="py-3.5 px-4">
                <button type="button" onClick={() => onSortChange?.('invoiceNumber')} aria-label={t('SORT_BY_ARIA', { column: t('COL_INVOICE') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_INVOICE')}</span>{onSortChange && renderSortIcon('invoiceNumber')}
                </button>
              </th>
              <th scope="col" aria-sort={getAriaSort('libraryName')} className="py-3.5 px-4">
                <button type="button" onClick={() => onSortChange?.('libraryName')} aria-label={t('SORT_BY_ARIA', { column: t('COL_LIBRARY_BRANCH') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_LIBRARY_BRANCH')}</span>{onSortChange && renderSortIcon('libraryName')}
                </button>
              </th>
              <th scope="col" className="py-3.5 px-4">{t('COL_PLAN')}</th>
              <th scope="col" aria-sort={getAriaSort('amountMinor')} className="py-3.5 px-4 text-right">
                <button type="button" onClick={() => onSortChange?.('amountMinor')} aria-label={t('SORT_BY_ARIA', { column: t('COL_AMOUNT') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_AMOUNT')}</span>{onSortChange && renderSortIcon('amountMinor')}
                </button>
              </th>
              <th scope="col" aria-sort={getAriaSort('paymentStatus')} className="py-3.5 px-4 text-center">
                <button type="button" onClick={() => onSortChange?.('paymentStatus')} aria-label={t('SORT_BY_ARIA', { column: t('COL_STATUS') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_STATUS')}</span>{onSortChange && renderSortIcon('paymentStatus')}
                </button>
              </th>
              <th scope="col" aria-sort={getAriaSort('invoiceDate')} className="py-3.5 px-4">
                <button type="button" onClick={() => onSortChange?.('invoiceDate')} aria-label={t('SORT_BY_ARIA', { column: t('COL_DATE') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_DATE')}</span>{onSortChange && renderSortIcon('invoiceDate')}
                </button>
              </th>
              <th scope="col" className="py-3.5 px-4 text-right">{t('COL_ACTION')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && pagedRecords.length === 0 ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`} className="motion-safe:animate-pulse">
                  <td colSpan={7} className="py-4 px-4">
                    <div className="h-4 rounded bg-input w-full" />
                  </td>
                </tr>
              ))
            ) : (
              pagedRecords.map((r) => {
              const statusCfg = BILLING_PAYMENT_STATUS_COLORS[r.paymentStatus] ?? { bg: 'bg-input border-border', text: 'text-text-secondary' };
              const isSelected = selectedRecord?.id === r.id;

              return (
                <tr
                  key={r.id}
                  className={`hover:bg-surface-hover motion-safe:transition-colors ${
                    isSelected ? 'bg-surface-highlight' : ''
                  }`}
                >
                  {/* Invoice # */}
                  <td className="py-3.5 px-4 font-mono text-xs text-primary-text font-bold whitespace-nowrap">
                    {displayValue(r.invoiceNumber)}
                  </td>

                  {/* Library & Branch */}
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-text-primary leading-tight">{displayValue(r.libraryName)}</p>
                    <p className="text-xs text-text-secondary mt-0.5">{displayValue(r.branchName)}</p>
                  </td>

                  {/* Subscription Plan & Cycle */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-medium text-text-primary">{displayValue(r.planName)}</span>
                      <span className="px-1.5 py-0.5 rounded text-xs font-mono uppercase bg-input border border-border text-text-secondary">
                        {localizeCycle(r.billingCycle)}
                      </span>
                    </div>
                  </td>

                  {/* Amount */}
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-success-text text-xs whitespace-nowrap tabular-nums">
                    {formatBillingCurrency(r.amountMinor, currency, locale)}
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border shadow-card ${statusCfg.bg} ${statusCfg.text}`}>
                      {localizeStatus(r.paymentStatus)}
                    </span>
                  </td>

                  {/* Invoice Date */}
                  <td className="py-3.5 px-4 text-text-secondary whitespace-nowrap font-mono text-xs">
                    {displayValue(r.invoiceDate)}
                  </td>

                  {/* Action: View full details in popup */}
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onSelectRecord(r)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-border bg-input hover:bg-surface-hover text-text-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
                      aria-label={t('TABLE_VIEW_ARIA', { invoice: r.invoiceNumber || r.id })}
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

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div className="p-3.5 border-t border-border flex items-center justify-between text-xs text-text-secondary bg-surface-zebra">
          <span className="tabular-nums">
            {t('TABLE_SHOWING', { from: (currentPage - 1) * pageSize + 1, to: Math.min(count, currentPage * pageSize), total: count })}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-border bg-input hover:bg-surface-hover text-text-primary disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-all"
              aria-label={t('TABLE_PREV_PAGE')}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <span className="px-2.5 py-1 rounded-lg bg-primary-subtle border border-border font-bold font-mono text-primary-text text-xs tabular-nums">
              {currentPage}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-border bg-input hover:bg-surface-hover text-text-primary disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-all"
              aria-label={t('TABLE_NEXT_PAGE')}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
