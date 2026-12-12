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
    <div className="sa-actions-bar flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 border-b border-indigo-500/20 bg-indigo-50/25 dark:bg-indigo-950/25">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-600 dark:text-indigo-400 pointer-events-none" />
          <input
            maxLength={100}
            aria-label={t('COPY.SEARCH_AUDIT_SAMPLE_BY_TARGET_OR_USER')}
            type="search"
            placeholder={t('COPY.SEARCH_SAMPLE_BY_TARGET_OR_USER')}
            className="sa-input pl-9 pr-8 py-2 rounded-xl border border-indigo-500/30 bg-white dark:bg-[#07091a]/80 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 w-56 sm:w-64"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            data-testid="superadmin-audit-logs-audit-logs-overview-search-audit-sample-by-target-or-user-2"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              title="Clear search"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <label className="sr-only" htmlFor="superadmin-audit-logs-action-filter">{t('COPY.FILTER_SAMPLE_LOGS_BY_ACTION')}</label>
        <select
          id="superadmin-audit-logs-action-filter"
          className="sa-select px-3 py-2 rounded-xl border border-indigo-500/30 bg-white dark:bg-[#07091a]/80 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-400 cursor-pointer"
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

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 text-xs font-semibold cursor-pointer motion-safe:transition-all"
            title="Clear all filters"
          >
            <RotateCcw size={12} className="text-rose-600 dark:text-rose-400" />
            <span>Reset</span>
          </button>
        )}

        <span className="text-xs text-indigo-700 dark:text-indigo-300/80 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20" aria-live="polite">
          {filteredCount} {t('COPY.SAMPLE_ENTRIES')}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 text-xs font-semibold cursor-pointer motion-safe:transition-all disabled:opacity-50"
          title="Refresh audit event stream"
        >
          <RotateCw size={13} className={`text-sky-400 ${isRefreshing ? 'motion-safe:animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>

        <button
          type="button"
          className="sa-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold shadow-md shadow-indigo-600/25 motion-safe:transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]"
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
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer motion-safe:transition-all"
          title="Print Audit Report"
        >
          <Printer size={13} className="text-slate-600 dark:text-slate-400" />
          <span>Print</span>
        </button>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 ml-1">
          {t('COPY.PAGE_SIZE')}
          <select
            className="sa-select px-2.5 py-1.5 rounded-xl border border-indigo-500/30 bg-white dark:bg-[#07091a]/80 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-400"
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
