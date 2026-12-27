'use client';

import { Download, Filter, RotateCcw, Search, Ticket, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerSettingsHelpSupportTicketsToolbarProps {
  totalTicketsCount: number;
  totalAllTicketsCount?: number;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  priorityFilter: string;
  setPriorityFilter: (val: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
}

export function ManagerSettingsHelpSupportTicketsToolbar({
  totalTicketsCount,
  totalAllTicketsCount,
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
  statusFilter,
  setStatusFilter,
  priorityFilter,
  setPriorityFilter,
  hasActiveFilters,
  onResetFilters,
  onExportCsv,
}: ManagerSettingsHelpSupportTicketsToolbarProps) {
  const tUi = useTranslations('manager.manager_help_support.ui');
  const activeFiltersCount =
    (searchQuery.trim() ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (priorityFilter !== 'all' ? 1 : 0);

  return (
    <div className="p-4 border-b border-border bg-card flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2">
            <Ticket size={16} className="text-text-primary" />
            <span className="text-xs font-bold text-text-primary tracking-wide uppercase">{tUi('ticket_log_title')}</span>
          </div>
          <span className="mgr-badge mgr-badge--info text-xs font-mono">
            {totalAllTicketsCount !== undefined && totalAllTicketsCount !== totalTicketsCount
              ? `${totalTicketsCount} / ${totalAllTicketsCount}`
              : `${totalTicketsCount}`}
          </span>
          {hasActiveFilters && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-text-primary border border-border">
              <Filter size={10} />
              <span>{activeFiltersCount}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {hasActiveFilters && (
            <button
              type="button" onClick={onResetFilters}
              className="min-h-11 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-text-secondary hover:text-danger hover:border-danger hover:bg-danger-bg cursor-pointer"
            >
              <RotateCcw size={12} /><span>{tUi('reset_filters')}</span>
            </button>
          )}
          <button
            type="button" onClick={onExportCsv}
            className="mgr-btn-outline min-h-11 inline-flex items-center gap-1.5 text-xs font-semibold py-1.5 px-3 rounded-lg border border-border bg-card hover:bg-surface-highlight cursor-pointer"
          >
            <Download size={13} className="text-text-secondary" /><span>{tUi('export_csv')}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center gap-2.5">
        <div className="relative flex-1 min-w-0 sm:min-w-[220px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none z-10" />
          <input
            id="mgr-support-search" name="ticketSearch" maxLength={100} type="text"
            placeholder={tUi('search_tickets_placeholder')}
            aria-label={tUi('search_tickets_placeholder')}
            className={`mgr-input min-h-11 !pl-10 ${searchQuery ? '!pr-10' : '!pr-4'} !py-2 text-xs w-full`}
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button" onClick={() => setSearchQuery('')} aria-label={tUi('clear_search')}
              className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full md:w-auto">
          <select
            id="mgr-support-filter-category" name="categoryFilter" aria-label={tUi('filter_by_category')}
            value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
            className={`mgr-select min-h-11 text-xs !py-2 px-3 w-full md:min-w-[140px] rounded-lg cursor-pointer ${categoryFilter !== 'all' ? '!border-primary !text-text-primary bg-primary-subtle font-semibold' : 'text-text-secondary bg-surface'}`}
          >
            <option value="all">{tUi('all_categories')}</option>
            <option value="billing">{tUi('billing_payments')}</option>
            <option value="technical">{tUi('technical_issue')}</option>
            <option value="feature">{tUi('feature_request')}</option>
            <option value="account">{tUi('account_settings')}</option>
            <option value="general">{tUi('general_inquiry')}</option>
            <option value="Finance">{tUi('ticket_category_finance')}</option>
          </select>

          <select
            id="mgr-support-filter-status" name="statusFilter" aria-label={tUi('filter_by_status')}
            value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className={`mgr-select min-h-11 text-xs !py-2 px-3 w-full md:min-w-[125px] rounded-lg cursor-pointer ${statusFilter !== 'all' ? '!border-primary !text-text-primary bg-primary-subtle font-semibold' : 'text-text-secondary bg-surface'}`}
          >
            <option value="all">{tUi('all_status')}</option>
            <option value="Open">{tUi('ticket_status_open')}</option>
            <option value="In Progress">{tUi('ticket_status_in_progress')}</option>
            <option value="Resolved">{tUi('ticket_status_resolved')}</option>
            <option value="Closed">{tUi('ticket_status_closed')}</option>
          </select>

          <select
            id="mgr-support-filter-priority" name="priorityFilter" aria-label={tUi('filter_by_priority')}
            value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}
            className={`mgr-select min-h-11 text-xs !py-2 px-3 w-full md:min-w-[130px] rounded-lg cursor-pointer ${priorityFilter !== 'all' ? '!border-primary !text-text-primary bg-primary-subtle font-semibold' : 'text-text-secondary bg-surface'}`}
          >
            <option value="all">{tUi('all_priorities')}</option>
            <option value="Urgent">{tUi('urgent')}</option>
            <option value="High">{tUi('high')}</option>
            <option value="Medium">{tUi('medium')}</option>
            <option value="Low">{tUi('low')}</option>
          </select>
        </div>
      </div>
    </div>
  );
}
