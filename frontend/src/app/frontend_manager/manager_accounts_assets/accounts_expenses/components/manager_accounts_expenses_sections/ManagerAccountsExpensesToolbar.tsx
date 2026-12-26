'use client';
// RESPONSIBILITY: Mode filter tabs, debounced search input, reset button, and CSV export triggers.
import { MANAGER_EXPENSES_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import { Building, CreditCard, Download, FileSpreadsheet, Loader2, RotateCcw, Search, Smartphone, Wallet, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsExpensesToolbarProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  modeFilter: string;
  setModeFilter: (val: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  searchedCount: number;
  totalCount: number;
  timeHorizonLabel: string;
  onExportCsv: () => void;
  onExportServerCsv: () => void;
  isExportingCsv?: boolean;
}

const MODE_TABS = [
  { id: 'all', labelKey: 'all_modes', icon: Wallet, activeClass: 'bg-primary border-primary text-on-primary' },
  { id: 'cash', labelKey: 'mode_cash_counter', icon: Wallet, activeClass: 'bg-success border-success text-on-success' },
  { id: 'upi', labelKey: 'mode_upi_qr', icon: Smartphone, activeClass: 'bg-info border-info text-on-info' },
  { id: 'card', labelKey: 'mode_card_pos', icon: CreditCard, activeClass: 'bg-purple-bg border-purple-text text-purple-text' },
  { id: 'bank', labelKey: 'mode_bank_transfer', icon: Building, activeClass: 'bg-warning border-warning text-on-warning' },
] as const;

export function ManagerAccountsExpensesToolbar({
  searchQuery,
  setSearchQuery,
  modeFilter,
  setModeFilter,
  hasActiveFilters,
  onResetFilters,
  searchedCount,
  totalCount,
  timeHorizonLabel,
  onExportCsv,
  onExportServerCsv,
  isExportingCsv = false,
}: ManagerAccountsExpensesToolbarProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');

  return (
    <div className="flex flex-col gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-card border border-border shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0" role="group" aria-label={tUi('payment_mode')}>
          {MODE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = modeFilter.toLowerCase() === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setModeFilter(tab.id)}
                className={`inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isActive
                    ? `${tab.activeClass} border font-bold`
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                }`}
              >
                <Icon size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                <span>{tUi(tab.labelKey)}</span>
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="self-start sm:self-auto inline-flex min-h-11 items-center gap-1.5 text-xs text-text-secondary hover:text-danger-text hover:bg-danger-bg px-3 py-2 rounded-lg motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('reset_filters')}</span>
          </button>
        )}
      </div>

      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1 flex items-center">
          <Search
            size={18}
            strokeWidth={2}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none z-10"
            aria-hidden="true"
          />
          <input
            id="expenses-search-input"
            name="searchQuery"
            maxLength={MANAGER_EXPENSES_LIMITS.SEARCH_MAX}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={tUi('search_placeholder')}
            placeholder={tUi('search_placeholder')}
            className="w-full min-h-11 text-xs rounded-xl bg-input border border-border py-2 pl-11 pr-12 text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus:border-border-focus"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-md hover:bg-surface-hover cursor-pointer z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              aria-label={tUi('clear_search')}
              title={tUi('clear_search')}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 justify-between lg:justify-end">
          <span className="text-xs font-semibold text-text-secondary px-1 shrink-0">
            {tUi('showing_records_summary', {
              shown: searchedCount,
              total: totalCount,
              horizon: timeHorizonLabel,
            })}
          </span>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('export_csv')}</span>
          </button>

          <button
            type="button"
            disabled={isExportingCsv}
            onClick={onExportServerCsv}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface-highlight text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-60"
          >
            {isExportingCsv ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <FileSpreadsheet size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{isExportingCsv ? tUi('exporting_server_csv') : tUi('export_server_csv')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsExpensesToolbar;
