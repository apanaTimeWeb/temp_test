'use client';

import { Download, Search, X, RotateCcw, RotateCw, Printer } from 'lucide-react';
import {
  SUPERADMIN_AUDIT_LOGS_OVERVIEW_PAGE_CLIENT_ACTION_OPTIONS,
  SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/constants/SuperadminAuditLogsOverviewStaticConstants';

interface SuperadminAuditLogsOverviewToolbarProps {
  t: (key: string) => string;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  actionFilter: string;
  onActionFilterChange: (val: string) => void;
  dateFrom: string;
  onDateFromChange: (val: string) => void;
  dateTo: string;
  onDateToChange: (val: string) => void;
  onClearDates: () => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  filteredCount: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
}

export default function SuperadminAuditLogsOverviewToolbar({
  t,
  searchTerm,
  onSearchChange,
  actionFilter,
  onActionFilterChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  onClearDates,
  hasActiveFilters,
  onResetFilters,
  filteredCount,
  isRefreshing,
  onRefresh,
  onExportCsv,
  onPrint,
  pageSize,
  onPageSizeChange,
}: SuperadminAuditLogsOverviewToolbarProps) {
  return (
    <div className="sa-actions-bar flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 border-b border-border bg-surface">
      <div className="flex flex-wrap items-center gap-3 min-w-0">
        <div className="relative min-w-0">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
          <input
            id="superadmin-audit-logs-search"
            name="search"
            maxLength={100}
            aria-label={t('COPY.SEARCH_AUDIT_SAMPLE_BY_TARGET_OR_USER')}
            type="search"
            placeholder={t('COPY.SEARCH_SAMPLE_BY_TARGET_OR_USER')}
            className="sa-input min-h-11 pl-9 pr-10 py-2 rounded-xl border border-border bg-input text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus w-full sm:w-64"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            data-testid="superadmin-audit-logs-audit-logs-overview-search-audit-sample-by-target-or-user-2"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
              title="Clear search"
              aria-label="Clear search"
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>

        <label className="sr-only" htmlFor="superadmin-audit-logs-action-filter">{t('COPY.FILTER_SAMPLE_LOGS_BY_ACTION')}</label>
        <select
          id="superadmin-audit-logs-action-filter"
          name="action"
          className="sa-select min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
          value={actionFilter}
          onChange={(e) => onActionFilterChange(e.target.value)}
          data-testid="superadmin-audit-logs-audit-logs-overview-superadmin-audit-logs-action-filter-3"
        >
          {SUPERADMIN_AUDIT_LOGS_OVERVIEW_PAGE_CLIENT_ACTION_OPTIONS.map((action) => (
            <option key={action} value={action}>
              {action === 'All Actions' ? t('COPY.ALL_ACTIONS') : action === 'Created' ? t('COPY.CREATED') : action === 'Updated' ? t('COPY.UPDATED') : action === 'Deleted' ? t('COPY.DELETED') : t('COPY.FEE_COLLECTED')}
            </option>
          ))}
        </select>

        <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
          <span>From</span>
          <input
            type="date"
            id="superadmin-audit-logs-date-from"
            data-testid="superadmin-audit-logs-date-from"
            aria-label="Filter audit logs date from"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e.target.value)}
            className="sa-input min-h-11 rounded-xl border border-border bg-input px-2.5 py-2 text-xs font-mono text-text-primary focus:outline-none focus:border-border-focus"
          />
        </label>
        <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
          <span>To</span>
          <input
            type="date"
            id="superadmin-audit-logs-date-to"
            data-testid="superadmin-audit-logs-date-to"
            aria-label="Filter audit logs date to"
            value={dateTo}
            onChange={(e) => onDateToChange(e.target.value)}
            className="sa-input min-h-11 rounded-xl border border-border bg-input px-2.5 py-2 text-xs font-mono text-text-primary focus:outline-none focus:border-border-focus"
          />
        </label>
        {(dateFrom || dateTo) && (
          <button
            type="button"
            data-testid="superadmin-audit-logs-clear-dates"
            onClick={onClearDates}
            className="min-h-11 rounded-xl border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Clear Dates
          </button>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-danger bg-danger-bg text-danger-text hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all"
            title="Clear all filters"
          >
            <RotateCcw size={12} className="text-danger-text" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}

        <span className="text-xs text-primary-text bg-primary-subtle px-2.5 py-1 rounded-full border border-primary" aria-live="polite">
          {filteredCount} {t('COPY.SAMPLE_ENTRIES')}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-info bg-info-bg text-info-text hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all disabled:opacity-50"
          title="Refresh audit event stream"
        >
          <RotateCw size={13} className={`text-info-text ${isRefreshing ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>

        <button
          type="button"
          className="sa-btn-primary min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm motion-safe:transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed motion-safe:active:scale-[0.98]"
          onClick={onExportCsv}
          disabled={filteredCount === 0}
          data-testid="superadmin-audit-logs-audit-logs-overview-export-sample-csv-5"
          title="Export audit log entries to CSV"
        >
          <Download size={13} aria-hidden="true" />
          <span>CSV</span>
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all"
          title="Print Audit Report"
        >
          <Printer size={13} className="text-text-secondary" aria-hidden="true" />
          <span>Print</span>
        </button>

        <label className="flex items-center gap-2 text-xs text-text-secondary ml-1">
          {t('COPY.PAGE_SIZE')}
          <select
            id="superadmin-audit-logs-toolbar-page-size"
            name="pageSize"
            className="sa-select min-h-11 px-2.5 py-1.5 rounded-xl border border-border bg-input text-xs text-text-primary focus:outline-none focus:border-border-focus"
            aria-label={t('COPY.PAGE_SIZE')}
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.currentTarget.value))}
            data-testid="superadmin-audit-logs-audit-logs-overview-page-size-4"
          >
            {SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
