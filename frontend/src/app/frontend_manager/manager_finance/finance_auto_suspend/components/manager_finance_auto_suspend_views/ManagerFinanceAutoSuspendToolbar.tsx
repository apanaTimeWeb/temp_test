'use client';

import { Download, MessageSquare, Printer, QrCode, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

interface ManagerFinanceAutoSuspendHeaderProps {
  title: string;
  subtitle: string;
  onOpenKiosk: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
}

export function ManagerFinanceAutoSuspendHeader({
  title,
  subtitle,
  onOpenKiosk,
  onExportCsv,
  onPrint,
}: ManagerFinanceAutoSuspendHeaderProps) {
  const tManagerUi = useTranslations('manager.manager_auto_suspend.ui');

  return (
    <div className="flex items-center justify-between gap-4 flex-wrap">
      <div>
        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary">{title}</h1>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-border">
            <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
            {tManagerUi('active_policy_badge')}
          </span>
        </div>
        <p className="text-sm text-text-secondary mt-1">{subtitle}</p>
      </div>

      <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
        <button
          type="button"
          data-testid="open-gate-kiosk-simulator-btn"
          onClick={onOpenKiosk}
          className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-xl text-xs font-bold bg-danger hover:opacity-90 text-on-danger shadow-sm motion-safe:transition-colors cursor-pointer flex-1 sm:flex-initial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          title={tManagerUi('title_open_kiosk')}
        >
          <QrCode size={14} aria-hidden="true" />
          <span>{tManagerUi('btn_test_gate_kiosk')}</span>
        </button>
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-primary text-text-secondary hover:text-text-primary border border-border cursor-pointer motion-safe:transition-all flex-1 sm:flex-initial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          title={tManagerUi('title_export_csv')}
        >
          <Download size={14} className="text-text-secondary" aria-hidden="true" />
          <span>{tManagerUi('export_csv')}</span>
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-primary text-text-secondary hover:text-text-primary border border-border cursor-pointer motion-safe:transition-all flex-1 sm:flex-initial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          title={tManagerUi('title_print_pdf')}
        >
          <Printer size={14} className="text-text-secondary" aria-hidden="true" />
          <span>{tManagerUi('btn_print_pdf')}</span>
        </button>
      </div>
    </div>
  );
}

interface ManagerFinanceAutoSuspendFilterBarProps {
  searchQuery: string;
  shiftFilter: string;
  overdueFilter: string;
  hasActiveFilters: boolean;
  filteredCount: number;
  totalCount: number;
  onSearchChange: (val: string) => void;
  onShiftChange: (val: string) => void;
  onOverdueChange: (val: string) => void;
  onResetFilters: () => void;
  onBulkWhatsApp: () => void;
}

export function ManagerFinanceAutoSuspendFilterBar({
  searchQuery,
  shiftFilter,
  overdueFilter,
  hasActiveFilters,
  filteredCount,
  totalCount,
  onSearchChange,
  onShiftChange,
  onOverdueChange,
  onResetFilters,
  onBulkWhatsApp,
}: ManagerFinanceAutoSuspendFilterBarProps) {
  const tManagerUi = useTranslations('manager.manager_auto_suspend.ui');
  const searchInputId = useId();
  const shiftSelectId = useId();
  const overdueSelectId = useId();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-surface-highlight border border-border">
      <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input
            id={searchInputId}
            name="searchQuery"
            maxLength={100}
            type="text"
            aria-label={tManagerUi('search_placeholder')}
            placeholder={tManagerUi('search_placeholder')}
            className="mgr-input !pl-10 !pr-11 text-xs w-full"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer p-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              aria-label={tManagerUi('btn_clear_search')}
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        <select
          id={shiftSelectId}
          name="shiftFilter"
          aria-label={tManagerUi('aria_filter_shift')}
          value={shiftFilter}
          onChange={(e) => onShiftChange(e.target.value)}
          className="min-h-11 rounded-lg border border-border bg-input px-3 py-1.5 text-xs font-medium text-text-primary hover:border-primary cursor-pointer flex-1 sm:flex-initial min-w-[120px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <option value="all">{tManagerUi('all_shifts')}</option>
          <option value="Morning">{tManagerUi('shift_morning')}</option>
          <option value="Afternoon">{tManagerUi('shift_afternoon')}</option>
          <option value="Evening">{tManagerUi('shift_evening')}</option>
          <option value="Night">{tManagerUi('shift_night')}</option>
          <option value="Full Day">{tManagerUi('shift_full_day')}</option>
        </select>

        <select
          id={overdueSelectId}
          name="overdueFilter"
          aria-label={tManagerUi('aria_filter_overdue')}
          value={overdueFilter}
          onChange={(e) => onOverdueChange(e.target.value)}
          className="min-h-11 rounded-lg border border-border bg-input px-3 py-1.5 text-xs font-medium text-text-primary hover:border-primary cursor-pointer flex-1 sm:flex-initial min-w-[130px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <option value="all">{tManagerUi('filter_all_overdue')}</option>
          <option value="7">{tManagerUi('filter_overdue_7')}</option>
          <option value="14">{tManagerUi('filter_overdue_14')}</option>
          <option value="30">{tManagerUi('filter_overdue_30')}</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 min-h-11 px-2.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            title={tManagerUi('title_reset_filters')}
          >
            <X size={13} aria-hidden="true" /> {tManagerUi('btn_reset')}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
        <button
          type="button"
          onClick={onBulkWhatsApp}
          disabled={filteredCount === 0}
          className="inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success hover:opacity-90 text-on-success motion-safe:transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          title={tManagerUi('title_bulk_wa')}
        >
          <MessageSquare size={13} aria-hidden="true" />
          <span>{tManagerUi('btn_bulk_wa', { count: filteredCount })}</span>
        </button>
        <div className="text-xs text-text-secondary font-medium flex items-center gap-1.5">
          <span>{tManagerUi('filter_showing_of', { filtered: filteredCount, total: totalCount })}</span>
        </div>
      </div>
    </div>
  );
}
