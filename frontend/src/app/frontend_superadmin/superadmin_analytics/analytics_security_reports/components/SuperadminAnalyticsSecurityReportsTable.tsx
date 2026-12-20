'use client';
// RESPONSIBILITY: Render tabular security event audit records focusing on essential metrics with Cyber-Luxury styling.

import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, AlertTriangle, ChevronLeft, ChevronRight, Eye, FileOutput, Key, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import type { SecurityReportTableRecord, SecurityEventType, SecuritySeverity } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/types/SuperadminAnalyticsSecurityReportsTypes';
import { formatSecurityEventLabel } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/utils/SuperadminAnalyticsSecurityReportsFormatters';
import { SuperadminAnalyticsSecurityReportsEmptyState } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsEmptyState';

interface Props {
  records: SecurityReportTableRecord[];
  isLoading: boolean;
  selectedRecord: SecurityReportTableRecord | null;
  onSelectRecord: (record: SecurityReportTableRecord) => void;
  onResetFilters?: () => void;
  totalCount: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSortChange?: (field: string) => void;
}

function getEventIcon(type: SecurityEventType) {
  switch (type) {
    case 'LOGIN_SUCCESS':
      return <ShieldCheck size={14} aria-hidden="true" className="text-success-text" />;
    case 'LOGIN_FAILED':
      return <ShieldAlert size={14} aria-hidden="true" className="text-warning-text" />;
    case 'ACCOUNT_LOCKED':
      return <Lock size={14} aria-hidden="true" className="text-danger-text" />;
    case 'PERMISSION_CHANGED':
      return <Key size={14} aria-hidden="true" className="text-purple-text" />;
    case 'DATA_EXPORTED':
      return <FileOutput size={14} aria-hidden="true" className="text-info-text" />;
    case 'SUSPICIOUS_ACTIVITY':
      return <AlertTriangle size={14} aria-hidden="true" className="text-danger-text motion-safe:animate-pulse" />;
    default:
      return <ShieldAlert size={14} aria-hidden="true" className="text-text-secondary" />;
  }
}

function getSeverityBadge(severity: SecuritySeverity) {
  switch (severity) {
    case 'CRITICAL':
      return 'bg-danger-bg text-danger-text border-border shadow-card';
    case 'HIGH':
      return 'bg-warning-bg text-warning-text border-border shadow-card';
    case 'MEDIUM':
      return 'bg-primary-subtle text-primary-text border-border shadow-card';
    case 'LOW':
    default:
      return 'bg-input text-text-secondary border-border';
  }
}

export function SuperadminAnalyticsSecurityReportsTable({
  records,
  isLoading,
  selectedRecord,
  onSelectRecord,
  onResetFilters,
  totalCount,
  currentPage,
  pageSize,
  onPageChange,
  sortBy,
  sortOrder,
  onSortChange,
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_SECURITY_REPORTS');
  if (records.length === 0 && !isLoading) {
    return <SuperadminAnalyticsSecurityReportsEmptyState onReset={onResetFilters} />;
  }

  const renderSortIcon = (field: string) => {
    if (sortBy !== field) return <ArrowUpDown size={12} aria-hidden="true" />;
    return sortOrder === 'asc' ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />;
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div
      className="rounded-2xl border border-border bg-card overflow-hidden shadow-card"
      data-testid="security-reports-table-container"
    >
      {/* ── Table Header Banner ── */}
      <div className="p-4 sm:p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface-zebra">
        <div>
          <h3 className="text-sm font-bold text-text-primary tracking-tight flex flex-wrap items-center gap-2">
            <span>{t('TABLE_TITLE')}</span>
            <span className="px-2 py-0.5 rounded-full bg-danger-bg border border-border text-danger-text font-mono text-xs font-semibold tabular-nums">
              {t('TABLE_EVENTS_COUNT', { count: totalCount })}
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
        <table className="w-full text-left text-xs" data-testid="security-reports-table">
          <thead className="whitespace-nowrap">
            <tr className="bg-surface-zebra text-text-secondary uppercase text-xs tracking-wider border-b border-border font-bold">
              <th scope="col" className="py-3.5 px-4">
                <button type="button" onClick={() => onSortChange?.('timestamp')} aria-label={t('SORT_BY_ARIA', { column: t('COL_TIMESTAMP') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_TIMESTAMP')}</span>{onSortChange && renderSortIcon('timestamp')}
                </button>
              </th>
              <th scope="col" className="py-3.5 px-4">
                <button type="button" onClick={() => onSortChange?.('eventType')} aria-label={t('SORT_BY_ARIA', { column: t('COL_EVENT') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_EVENT')}</span>{onSortChange && renderSortIcon('eventType')}
                </button>
              </th>
              <th scope="col" className="py-3.5 px-4 text-center">
                <button type="button" onClick={() => onSortChange?.('severity')} aria-label={t('SORT_BY_ARIA', { column: t('COL_SEVERITY') })} className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-text-primary">
                  <span>{t('COL_SEVERITY')}</span>{onSortChange && renderSortIcon('severity')}
                </button>
              </th>
              <th scope="col" className="py-3.5 px-4">{t('COL_LIBRARY_BRANCH')}</th>
              <th scope="col" className="py-3.5 px-4">{t('COL_ACTOR')}</th>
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
                  {/* Timestamp */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="font-mono text-text-secondary text-xs">{displayValue(r.timestamp)}</span>
                  </td>

                  {/* Event Type with Icon */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {getEventIcon(r.eventType)}
                      <span className="font-semibold text-text-primary">
                        {formatSecurityEventLabel(r.eventType)}
                      </span>
                    </div>
                  </td>

                  {/* Severity */}
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${getSeverityBadge(
                        r.severity
                      )}`}
                    >
                      {r.severity}
                    </span>
                  </td>

                  {/* Library & Branch */}
                  <td className="py-3.5 px-4">
                    <div>
                      <p className="font-bold text-text-primary leading-tight">{displayValue(r.libraryName)}</p>
                      <p className="text-xs text-text-secondary mt-0.5">{displayValue(r.branchName)}</p>
                    </div>
                  </td>

                  {/* Actor / User */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="font-medium text-text-primary">{displayValue(r.adminName)}</span>
                  </td>

                  {/* Action: View full audit payload in popup */}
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
          <span className="px-2.5 py-1 rounded-lg bg-primary-subtle border border-border font-bold font-mono text-primary-text text-xs tabular-nums">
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
