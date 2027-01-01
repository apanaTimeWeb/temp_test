// RESPONSIBILITY: Render localized, mobile-first search, plan/cycle/status filters, Bulk WhatsApp trigger, and export toolbar for subscriptions_overview.
'use client';

import { useTranslations } from 'next-intl';
import { Download, FileSpreadsheet, MessageSquare, Printer, RotateCcw, Search, X } from 'lucide-react';
import { SUPERADMIN_SUBSCRIPTION_DISPLAY_STATUSES } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/superadmin_subscriptions_overview.schema';

interface SuperadminSubscriptionsOverviewFilterBarProps {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  planFilter: string;
  setPlanFilter: (v: string) => void;
  cycleFilter: string;
  setCycleFilter: (v: string) => void;
  planOptions: readonly string[];
  onReset: () => void;
  onOpenBulkWhatsApp: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
  filteredCount: number;
  totalCount: number;
}

export default function SuperadminSubscriptionsOverviewFilterBar({
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  planFilter,
  setPlanFilter,
  cycleFilter,
  setCycleFilter,
  planOptions,
  onReset,
  onOpenBulkWhatsApp,
  onExportCsv,
  onExportExcel,
  onPrint,
  filteredCount,
  totalCount,
}: SuperadminSubscriptionsOverviewFilterBarProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const hasActiveFilters =
    searchQuery !== '' || statusFilter !== 'all' || planFilter !== 'all' || cycleFilter !== 'all';

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-border bg-card shadow-sm flex-wrap">
      <div className="relative flex-1 min-w-48">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
        <input id="sup-subscriptions-overview-filter-bar-search-query" name="sup-subscriptions-overview-filter-bar-search-query"
          maxLength={120}
          type="search"
          aria-label={t('COPY.FILTER_SEARCH_ARIA')}
          placeholder={t('COPY.FILTER_SEARCH_PLACEHOLDER')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full min-h-11 pl-9 pr-9 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label={t('COPY.FILTER_CLEAR_SEARCH')}
            className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <select id="sup-subscriptions-overview-filter-bar-plan-filter" name="sup-subscriptions-overview-filter-bar-plan-filter"
        aria-label={t('COPY.FILTER_PLAN_ARIA')}
        value={planFilter}
        onChange={(e) => setPlanFilter(e.target.value)}
        className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        <option value="all">{t('COPY.FILTER_PLAN_ALL')}</option>
        {planOptions.map((planName) => (
          <option key={planName} value={planName}>
            {planName}
          </option>
        ))}
      </select>

      <select id="sup-subscriptions-overview-filter-bar-cycle-filter" name="sup-subscriptions-overview-filter-bar-cycle-filter"
        aria-label={t('COPY.FILTER_CYCLE_ARIA')}
        value={cycleFilter}
        onChange={(e) => setCycleFilter(e.target.value)}
        className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        <option value="all">{t('COPY.FILTER_CYCLE_ALL')}</option>
        <option value="Monthly">{t('COPY.CYCLE_MONTHLY')}</option>
        <option value="Half-Yearly">{t('COPY.CYCLE_HALF_YEARLY')}</option>
        <option value="Yearly">{t('COPY.CYCLE_YEARLY')}</option>
      </select>

      <select id="sup-subscriptions-overview-filter-bar-status-filter" name="sup-subscriptions-overview-filter-bar-status-filter"
        aria-label={t('COPY.FILTER_STATUS_ARIA')}
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        <option value="all">{t('COPY.FILTER_STATUS_ALL')}</option>
        <option value="grace_due">{t('COPY.KPI_GRACE_DUE')}</option>
        <option value="restricted">{t('COPY.KPI_RESTRICTED')}</option>
        {SUPERADMIN_SUBSCRIPTION_DISPLAY_STATUSES.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-lg text-danger-text hover:bg-surface-hover bg-danger-bg border border-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          aria-label={t('COPY.FILTER_RESET')}
          title={t('COPY.FILTER_RESET')}
        >
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      )}

      <div className="flex items-center gap-1.5 flex-wrap sm:ml-auto">
        <button
          type="button"
          onClick={onOpenBulkWhatsApp}
          disabled={filteredCount === 0}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-success bg-success-bg text-success-text hover:bg-surface-hover text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          title={t('COPY.BULK_WHATSAPP_TITLE')}
          data-testid="superadmin-subscriptions-overview-bulk-wa-btn"
        >
          <MessageSquare size={14} aria-hidden="true" />
          <span>{t('COPY.BULK_WHATSAPP_BUTTON', { count: filteredCount })}</span>
        </button>
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          title={t('COPY.EXPORT_CSV_TITLE')}
        >
          <Download size={14} aria-hidden="true" />
          <span>{t('COPY.EXPORT_CSV')}</span>
        </button>
        <button
          type="button"
          onClick={onExportExcel}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-success bg-success-bg text-success-text hover:bg-surface-hover text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          title={t('COPY.EXPORT_EXCEL_TITLE')}
        >
          <FileSpreadsheet size={14} aria-hidden="true" />
          <span>{t('COPY.EXPORT_EXCEL')}</span>
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface text-text-primary hover:bg-surface-hover text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          title={t('COPY.EXPORT_PRINT_TITLE')}
        >
          <Printer size={14} aria-hidden="true" />
          <span>{t('COPY.EXPORT_PRINT')}</span>
        </button>
        <span className="text-xs text-text-primary font-medium px-2.5 py-2 rounded-lg bg-card border border-border">
          {t('COPY.FILTER_COUNT_OF', { filtered: filteredCount, total: totalCount })}
        </span>
      </div>
    </div>
  );
}
