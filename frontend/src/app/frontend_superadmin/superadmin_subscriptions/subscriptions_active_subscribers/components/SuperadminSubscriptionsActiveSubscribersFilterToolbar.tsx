// RESPONSIBILITY: Render localized search, dynamic plan/status/cycle filters, exports, and bulk WhatsApp trigger for active subscribers.
// FLOW: PageClient -> SuperadminSubscriptionsActiveSubscribersFilterToolbar -> filter/export/modal callbacks.
'use client';

import { Download, FileSpreadsheet, MessageSquare, Printer, RotateCcw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface SuperadminSubscriptionsActiveSubscribersFilterToolbarProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  planFilter: string;
  setPlanFilter: (p: string) => void;
  planOptions: readonly string[];
  statusFilter: string;
  setStatusFilter: (s: string) => void;
  cycleFilter: string;
  setCycleFilter: (c: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrintRoster: () => void;
  onBulkWhatsApp?: () => void;
  filteredCount?: number;
}

export function SuperadminSubscriptionsActiveSubscribersFilterToolbar({
  searchQuery,
  setSearchQuery,
  planFilter,
  setPlanFilter,
  planOptions,
  statusFilter,
  setStatusFilter,
  cycleFilter,
  setCycleFilter,
  hasActiveFilters,
  onResetFilters,
  onExportCsv,
  onExportExcel,
  onPrintRoster,
  onBulkWhatsApp,
  filteredCount,
}: SuperadminSubscriptionsActiveSubscribersFilterToolbarProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const activeCount = filteredCount ?? 0;

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-4 rounded-2xl border border-border bg-card shadow-card flex-wrap">
      {/* Search Input */}
      <div className="relative flex-1 min-w-48 w-full sm:w-auto">
        <Search size={14} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" />
        <input
          maxLength={120}
          type="search"
          aria-label={t('COPY.FILTER_SEARCH_ARIA')}
          placeholder={t('COPY.FILTER_SEARCH_PLACEHOLDER')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="min-h-11 w-full pl-9 pr-9 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all"
        />
        {searchQuery && (
          <button
            type="button"
            aria-label={t('COPY.FILTER_CLEAR_SEARCH_ARIA')}
            onClick={() => setSearchQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-8 items-center justify-center rounded-md text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <X size={13} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Plan Filter (derived dynamically from live backend records) */}
      <select
        aria-label={t('COPY.FILTER_PLAN_ARIA')}
        value={planFilter}
        onChange={(e) => setPlanFilter(e.target.value)}
        className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs font-medium text-text-primary hover:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-xs cursor-pointer w-full sm:w-auto"
      >
        <option value="all">{t('COPY.FILTER_ALL_PLANS')}</option>
        {planOptions.map((planName) => (
          <option key={planName} value={planName}>
            {planName}
          </option>
        ))}
      </select>

      {/* Status Filter */}
      <select
        aria-label={t('COPY.FILTER_STATUS_ARIA')}
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs font-medium text-text-primary hover:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-xs cursor-pointer w-full sm:w-auto"
      >
        <option value="all">{t('COPY.FILTER_ALL_STATUSES')}</option>
        <option value="Paid">{t('COPY.STATUS_PAID')}</option>
        <option value="Due Soon">{t('COPY.STATUS_DUE_SOON')}</option>
        <option value="Overdue">{t('COPY.STATUS_OVERDUE')}</option>
      </select>

      {/* Cycle Filter */}
      <select
        aria-label={t('COPY.FILTER_CYCLE_ARIA')}
        value={cycleFilter}
        onChange={(e) => setCycleFilter(e.target.value)}
        className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs font-medium text-text-primary hover:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-xs cursor-pointer w-full sm:w-auto"
      >
        <option value="all">{t('COPY.FILTER_ALL_CYCLES')}</option>
        <option value="Monthly">{t('COPY.CYCLE_MONTHLY')}</option>
        <option value="Yearly">{t('COPY.CYCLE_YEARLY')}</option>
      </select>

      {/* Reset Filter Button */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-danger-border bg-danger-bg text-danger-text hover:bg-surface-hover text-xs font-semibold cursor-pointer motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring w-full sm:w-auto justify-center"
        >
          <RotateCcw size={12} aria-hidden="true" />
          <span>{t('COPY.FILTER_RESET')}</span>
        </button>
      )}

      {/* Action / Export Toolbar Buttons */}
      <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
        {onBulkWhatsApp && (
          <button
            type="button"
            onClick={onBulkWhatsApp}
            disabled={activeCount === 0}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-success-border bg-success-bg hover:bg-surface-hover text-xs font-semibold text-success-text motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
            title={t('COPY.BTN_BULK_WHATSAPP_TITLE')}
          >
            <MessageSquare size={13} aria-hidden="true" />
            <span>{t('COPY.BTN_BULK_WHATSAPP', { count: activeCount })}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-xs font-semibold text-text-primary motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer shadow-xs"
          title={t('COPY.BTN_EXPORT_CSV_TITLE')}
        >
          <Download size={13} aria-hidden="true" className="text-primary-text" />
          <span>{t('COPY.BTN_EXPORT_CSV')}</span>
        </button>

        <button
          type="button"
          onClick={onExportExcel}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-success-border bg-success-bg hover:bg-surface-hover text-xs font-semibold text-success-text motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer shadow-xs"
          title={t('COPY.BTN_EXPORT_EXCEL_TITLE')}
        >
          <FileSpreadsheet size={13} aria-hidden="true" />
          <span>{t('COPY.BTN_EXPORT_EXCEL')}</span>
        </button>

        <button
          type="button"
          onClick={onPrintRoster}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-xs font-semibold text-text-primary motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer shadow-xs"
          title={t('COPY.BTN_PRINT_TITLE')}
        >
          <Printer size={13} aria-hidden="true" className="text-text-secondary" />
          <span>{t('COPY.BTN_PRINT')}</span>
        </button>
      </div>
    </div>
  );
}
export default SuperadminSubscriptionsActiveSubscribersFilterToolbar;
