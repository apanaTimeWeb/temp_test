// RESPONSIBILITY: Tab bar, search input, reset button, and CSV/Excel/Print export toolbar for daily cash settlements.
'use client';

import type { TabFilter } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/hooks/useAdminAccountsDailySettlementState';
import { Download, FileSpreadsheet, Printer, RotateCcw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useRef } from 'react';

const TAB_ORDER: readonly TabFilter[] = ['ALL', 'PENDING_APPROVAL', 'APPROVED', 'DISCREPANCY_FLAGGED'];

interface AdminAccountsDailySettlementToolbarProps {
  tabFilter: TabFilter;
  setTabFilter: (next: TabFilter) => void;
  allTabCount: number;
  pendingCount: number;
  flaggedCount: number;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrintSummary: () => void;
}

export function AdminAccountsDailySettlementToolbar({
  tabFilter,
  setTabFilter,
  allTabCount,
  pendingCount,
  flaggedCount,
  searchQuery,
  setSearchQuery,
  hasActiveFilters,
  onResetFilters,
  onExportCsv,
  onExportExcel,
  onPrintSummary,
}: AdminAccountsDailySettlementToolbarProps) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  const tabRefs = useRef<Partial<Record<TabFilter, HTMLButtonElement | null>>>({});

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentTab: TabFilter) => {
    const currentIndex = TAB_ORDER.indexOf(currentTab);
    if (currentIndex === -1) return;
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TAB_ORDER.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_ORDER.length - 1;
    else return;
    event.preventDefault();
    const nextTab = TAB_ORDER[nextIndex];
    if (!nextTab) return;
    setTabFilter(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  const tabCls = (active: boolean) =>
    `min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
      active ? 'border-primary text-primary-text font-semibold' : 'border-transparent text-text-secondary hover:text-text-primary'
    }`;

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label={t('TITLE')} className="flex border-b border-border overflow-x-auto gap-2">
        <button ref={(el) => { tabRefs.current.ALL = el; }} type="button" role="tab" data-testid="admin_accounts_daily_settlement-tab-all" aria-selected={tabFilter === 'ALL'} tabIndex={tabFilter === 'ALL' ? 0 : -1} onKeyDown={(e) => handleTabKeyDown(e, 'ALL')} onClick={() => setTabFilter('ALL')} className={tabCls(tabFilter === 'ALL')}>
          {t('TABS.ALL')} ({allTabCount})
        </button>
        <button ref={(el) => { tabRefs.current.PENDING_APPROVAL = el; }} type="button" role="tab" data-testid="admin_accounts_daily_settlement-tab-pending" aria-selected={tabFilter === 'PENDING_APPROVAL'} tabIndex={tabFilter === 'PENDING_APPROVAL' ? 0 : -1} onKeyDown={(e) => handleTabKeyDown(e, 'PENDING_APPROVAL')} onClick={() => setTabFilter('PENDING_APPROVAL')} className={tabCls(tabFilter === 'PENDING_APPROVAL')}>
          {t('TABS.PENDING')}
          {pendingCount > 0 && (
            <span className="ms-1.5 rounded-full bg-warning-bg px-2 py-0.5 text-xs font-bold text-warning-text">
              {pendingCount}
            </span>
          )}
        </button>
        <button ref={(el) => { tabRefs.current.APPROVED = el; }} type="button" role="tab" data-testid="admin_accounts_daily_settlement-tab-approved" aria-selected={tabFilter === 'APPROVED'} tabIndex={tabFilter === 'APPROVED' ? 0 : -1} onKeyDown={(e) => handleTabKeyDown(e, 'APPROVED')} onClick={() => setTabFilter('APPROVED')} className={tabCls(tabFilter === 'APPROVED')}>
          {t('TABS.APPROVED')}
        </button>
        <button ref={(el) => { tabRefs.current.DISCREPANCY_FLAGGED = el; }} type="button" role="tab" data-testid="admin_accounts_daily_settlement-tab-flagged" aria-selected={tabFilter === 'DISCREPANCY_FLAGGED'} tabIndex={tabFilter === 'DISCREPANCY_FLAGGED' ? 0 : -1} onKeyDown={(e) => handleTabKeyDown(e, 'DISCREPANCY_FLAGGED')} onClick={() => setTabFilter('DISCREPANCY_FLAGGED')} className={tabCls(tabFilter === 'DISCREPANCY_FLAGGED')}>
          {t('TABS.FLAGGED')}
          {flaggedCount > 0 && (
            <span className="ms-1.5 rounded-full bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-text">
              {flaggedCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input id="adm-accounts-daily-settlement-toolbar-search-query" name="adm-accounts-daily-settlement-toolbar-search-query"
              maxLength={120}
              type="text"
              data-testid="admin_accounts_daily_settlement-search"
              aria-label={t('FILTERS.SEARCH_PLACEHOLDER')}
              placeholder={t('FILTERS.SEARCH_PLACEHOLDER')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-11 w-full rounded-md border border-border-input bg-input ps-9 pe-3 py-1.5 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('FILTERS.CLEAR_FILTERS')}</span>
            </button>
          )}

          <div className="flex flex-wrap items-center gap-1.5 ps-2 border-s border-border">
            <button
              type="button"
              data-testid="admin_accounts_daily_settlement-export-csv"
              onClick={onExportCsv}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
              title={t('EXPORT_CSV_TITLE')}
            >
              <Download size={13} className="text-success-text" aria-hidden="true" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              data-testid="admin_accounts_daily_settlement-export-excel"
              onClick={onExportExcel}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
              title={t('EXPORT_EXCEL_TITLE')}
            >
              <FileSpreadsheet size={13} className="text-success-text" aria-hidden="true" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              data-testid="admin_accounts_daily_settlement-print"
              onClick={onPrintSummary}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
              title={t('PRINT_SUMMARY')}
            >
              <Printer size={13} className="text-info-text" aria-hidden="true" />
              <span>{t('PRINT_SUMMARY')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminAccountsDailySettlementToolbar;
