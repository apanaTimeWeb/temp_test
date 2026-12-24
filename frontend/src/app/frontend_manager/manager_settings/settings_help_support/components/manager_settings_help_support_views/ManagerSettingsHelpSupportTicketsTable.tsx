'use client';

import { useState } from 'react';
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, CheckCircle, Clock, Eye, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ManagerSettingsHelpSupportEmptyState } from '@/app/frontend_manager/manager_settings/settings_help_support/components/ManagerSettingsHelpSupportEmptyState';
import { ManagerSettingsHelpSupportTablePagination } from '@/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportTablePagination';
import { ManagerSettingsHelpSupportTicketDetailModal } from '@/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportTicketDetailModal';
import { ManagerSettingsHelpSupportTicketsToolbar } from '@/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportTicketsToolbar';
import type { ManagerSettingsHelpSupportTicket } from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';
import { formatManagerHelpSupportCalendarDate } from '@/app/frontend_manager/manager_settings/settings_help_support/utils/ManagerSettingsHelpSupportDateFormatting';

export type ManagerSettingsHelpSupportTicketItem = ManagerSettingsHelpSupportTicket;

export type TicketSortField = 'id' | 'subject' | 'category' | 'priority' | 'status' | 'date';

interface ManagerSettingsHelpSupportTicketsTableProps {
  filteredTickets: ManagerSettingsHelpSupportTicketItem[];
  paginatedTickets: ManagerSettingsHelpSupportTicketItem[];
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
  sortField: TicketSortField | null;
  sortDirection: 'asc' | 'desc';
  toggleSort: (field: TicketSortField) => void;
  locale: string;
  totalRows: number;
  startItem: number;
  endItem: number;
  effectivePage: number;
  pageCount: number;
  pageSize: number;
  setPageSize: (size: number) => void;
  setPage: (updater: number | ((prev: number) => number)) => void;
}

export function ManagerSettingsHelpSupportTicketsTable({
  filteredTickets,
  paginatedTickets,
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
  sortField,
  sortDirection,
  toggleSort,
  locale,
  totalRows,
  startItem,
  endItem,
  effectivePage,
  pageCount,
  pageSize,
  setPageSize,
  setPage,
}: ManagerSettingsHelpSupportTicketsTableProps) {
  const tManagerUi = useTranslations('manager.manager_help_support.ui');
  const [selectedTicket, setSelectedTicket] = useState<ManagerSettingsHelpSupportTicketItem | null>(null);

  const renderSortableHeader = (field: TicketSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className="p-4 font-semibold"
      >
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-1 -mx-1"
          aria-label={`${label}, sort ${
            isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'
          }`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown
              size={14}
              className="text-text-secondary group-hover:text-text-primary motion-safe:transition-colors shrink-0"
              aria-hidden="true"
            />
          )}
        </button>
      </th>
    );
  };

  const renderStatus = (status: string) => {
    if (status === 'Open') {
      return (
        <div className="flex items-center gap-1.5 text-sm">
          <Clock size={14} className="text-warning shrink-0" />
          <span className="text-warning font-medium">{tManagerUi('ticket_status_open')}</span>
        </div>
      );
    }
    if (status === 'In Progress') {
      return (
        <div className="flex items-center gap-1.5 text-sm">
          <Clock size={14} className="text-info shrink-0" />
          <span className="text-info font-medium">{status}</span>
        </div>
      );
    }
    if (status === 'Resolved') {
      return (
        <div className="flex items-center gap-1.5 text-sm">
          <CheckCircle size={14} className="text-success shrink-0" />
          <span className="text-success font-medium">{status}</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-1.5 text-sm">
        <CheckCircle size={14} className="text-success shrink-0" />
        <span className="text-success font-medium">
          {status === 'Closed' ? tManagerUi('ticket_status_closed') : status}
        </span>
      </div>
    );
  };

  return (
    <div className="mgr-card p-0 overflow-hidden">
      <ManagerSettingsHelpSupportTicketsToolbar
        totalTicketsCount={filteredTickets.length} totalAllTicketsCount={totalAllTicketsCount}
        searchQuery={searchQuery} setSearchQuery={setSearchQuery}
        categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter}
        statusFilter={statusFilter} setStatusFilter={setStatusFilter}
        priorityFilter={priorityFilter} setPriorityFilter={setPriorityFilter}
        hasActiveFilters={hasActiveFilters} onResetFilters={onResetFilters} onExportCsv={onExportCsv}
      />

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="bg-surface-highlight border-b border-border text-text-secondary text-xs uppercase font-semibold">
              {renderSortableHeader('id', tManagerUi('ticket_id'))}
              {renderSortableHeader('subject', tManagerUi('subject'))}
              {renderSortableHeader('category', tManagerUi('category'))}
              {renderSortableHeader('priority', tManagerUi('priority'))}
              {renderSortableHeader('status', tManagerUi('status'))}
              {renderSortableHeader('date', tManagerUi('date'))}
              <th scope="col" className="p-4 font-semibold text-xs uppercase tracking-wider text-text-secondary text-right">{tManagerUi('details')}</th>
            </tr>
          </thead>
          <tbody>
            {filteredTickets.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <ManagerSettingsHelpSupportEmptyState
                    className="p-10 text-center text-text-secondary"
                    testId="manager-help-support-tickets-empty"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5 max-w-sm mx-auto">
                      <div className="w-10 h-10 rounded-full bg-surface-highlight flex items-center justify-center text-text-secondary mb-1">
                        <AlertCircle size={20} />
                      </div>
                      <p className="text-sm font-medium text-text-primary">
                        {searchQuery
                          ? 'No tickets found matching your search query.'
                          : tManagerUi('no_tickets_found')}
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                        >
                          <RotateCcw size={12} />
                          <span>Reset all filters</span>
                        </button>
                      )}
                    </div>
                  </ManagerSettingsHelpSupportEmptyState>
                </td>
              </tr>
            ) : (
              paginatedTickets.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => setSelectedTicket(t)}
                  className="border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra h-12 motion-safe:transition-colors cursor-pointer"
                >
                  <td className="p-4 text-sm font-mono font-medium text-text-primary">{t.id}</td>
                  <td className="p-4 text-sm font-medium text-text-primary">{t.subject}</td>
                  <td className="p-4 text-sm text-text-secondary">
                    {t.category === 'Finance'
                      ? tManagerUi('ticket_category_finance')
                      : t.category === 'General'
                      ? tManagerUi('ticket_category_general')
                      : t.category}
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        t.priority === 'High'
                          ? 'bg-danger-bg text-danger'
                          : t.priority === 'Medium'
                          ? 'bg-warning-bg text-warning'
                          : 'bg-success-bg text-success'
                      }`}
                    >
                      {t.priority === 'High'
                        ? tManagerUi('high')
                        : t.priority === 'Medium'
                        ? tManagerUi('medium')
                        : t.priority === 'Low'
                        ? tManagerUi('low')
                        : t.priority}
                    </span>
                  </td>
                  <td className="p-4">{renderStatus(t.status)}</td>
                  <td className="p-4 text-sm text-text-secondary font-mono">
                    {formatManagerHelpSupportCalendarDate(t.date, locale)}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setSelectedTicket(t); }}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
                    >
                      <Eye size={14} aria-hidden="true" />
                      <span>{t.repliesCount ? `${tManagerUi('view')} (${t.repliesCount})` : tManagerUi('view')}</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <ManagerSettingsHelpSupportTablePagination
          totalRows={totalRows} startItem={startItem} endItem={endItem}
          effectivePage={effectivePage} pageCount={pageCount}
          pageSize={pageSize} setPageSize={setPageSize} setPage={setPage}
        />
      </div>
      <ManagerSettingsHelpSupportTicketDetailModal
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
      />
    </div>
  );
}
