'use client';
// RESPONSIBILITY: Renders status filter tabs, debounced search input, shift filter select, and CSV export trigger.

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  Loader2,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ManagerAccountsDailySettlementToolbarProps {
  filteredCount: number;
  totalCount: number;
  dateScopeLabel: string;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  shiftFilter: string;
  setShiftFilter: (val: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
  isExporting?: boolean;
  counts?: {
    all: number;
    settled: number;
    pending: number;
    variance?: number;
  };
}

export function ManagerAccountsDailySettlementToolbar({
  totalCount,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  shiftFilter,
  setShiftFilter,
  hasActiveFilters,
  onResetFilters,
  onExportCsv,
  isExporting = false,
  counts,
}: ManagerAccountsDailySettlementToolbarProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');

  const statusTabs = [
    {
      id: 'all',
      label: tUi('tab_all_shifts'),
      count: counts ? counts.all : totalCount,
      icon: Layers,
      activeClass: 'bg-primary border-primary text-on-primary shadow-card',
    },
    {
      id: 'settled',
      label: tUi('tab_settled_verified'),
      count: counts ? counts.settled : 0,
      icon: CheckCircle2,
      activeClass: 'bg-success border-success text-on-success shadow-card',
    },
    {
      id: 'pending',
      label: tUi('tab_pending_verification'),
      count: counts ? counts.pending : 0,
      icon: Clock,
      activeClass: 'bg-warning border-warning text-on-warning shadow-card',
    },
    {
      id: 'variance',
      label: tUi('tab_variance'),
      count: counts?.variance ?? 0,
      icon: AlertTriangle,
      activeClass: 'bg-purple-bg border-purple-text text-purple-text shadow-card',
    },
  ];

  return (
    <div className="flex flex-col gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-card border border-border shadow-card print:hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 max-w-full">
          {statusTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = statusFilter.toLowerCase() === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  isActive
                    ? `${tab.activeClass} border shadow-card`
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                }`}
              >
                <Icon size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                    isActive
                      ? 'bg-card text-text-primary'
                      : 'bg-surface-highlight text-text-secondary'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="self-end sm:self-auto inline-flex min-h-11 items-center gap-1.5 text-xs text-text-secondary hover:text-danger-text hover:bg-danger-bg px-3 py-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            title={tUi('reset_filters_title')}
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('reset_filters')}</span>
          </button>
        )}
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 flex items-center min-w-0">
          <label htmlFor="daily-settlement-search" className="sr-only">
            {tUi('search_placeholder')}
          </label>
          <Search
            size={18}
            strokeWidth={2}
            aria-hidden="true"
            className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
          />
          <input
            id="daily-settlement-search"
            name="searchQuery"
            maxLength={100}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tUi('search_placeholder')}
            className="w-full min-h-11 text-xs rounded-xl bg-input border border-border py-2 ps-10 pe-11 text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus motion-safe:transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute end-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-md hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              aria-label={tUi('clear_search')}
              title={tUi('clear_search')}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
          <select
            id="daily-settlement-shift-filter"
            name="shiftFilter"
            aria-label={tUi('filter_by_shift')}
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value)}
            className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus cursor-pointer w-full sm:w-auto"
          >
            <option value="all">{tUi('all_shifts')}</option>
            <option value="Morning">{tUi('shift_morning')}</option>
            <option value="Afternoon">{tUi('shift_afternoon')}</option>
            <option value="Evening">{tUi('shift_evening')}</option>
            <option value="Night">{tUi('shift_night')}</option>
            <option value="Full Day">{tUi('shift_full_day')}</option>
          </select>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={isExporting}
            className="inline-flex min-h-11 min-w-28 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
            title={tUi('export_csv_title')}
          >
            {isExporting ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Download size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{tUi('export_csv')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsDailySettlementToolbar;
