'use client';
// RESPONSIBILITY: Provide the page/orchestration entry component for settings_help_support with live tickets, status, and announcements.

import { ArrowLeft, LifeBuoy, Plus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

import { ManagerSettingsHelpSupportLoadingState } from '@/app/frontend_manager/manager_settings/settings_help_support/components/ManagerSettingsHelpSupportLoadingState';
import { ManagerSettingsHelpSupportTicketForm } from '@/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_forms/ManagerSettingsHelpSupportTicketForm';
import { ManagerSettingsHelpSupportTabs } from '@/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_sections/ManagerSettingsHelpSupportTabs';
import { ManagerSettingsHelpSupportAnnouncements } from '@/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportAnnouncements';
import {
  ManagerSettingsHelpSupportTicketsTable,
  type TicketSortField,
} from '@/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportTicketsTable';
import { MANAGER_HELP_SUPPORT_TABS } from '@/app/frontend_manager/manager_settings/settings_help_support/constants/ManagerSettingsHelpSupportConstants';
import { useManagerHelpSupportPageState } from '@/app/frontend_manager/manager_settings/settings_help_support/hooks/useManagerSettingsHelpSupportPageState';
import {
  formatHelpSupportLocalIsoDate,
  HelpSupportApiError,
  normalizeHelpSupportCategoryKey,
  resolveSafeHelpSupportErrorMessage,
} from '@/app/frontend_manager/manager_settings/settings_help_support/utils/ManagerSettingsHelpSupportFormatting';

export default function ManagerSettingsHelpSupportPage() {
  const tManagerUi = useTranslations('manager.manager_help_support.ui');
  const locale = useLocale();

  const {
    activeTab, setActiveTab,
    ticketTab, setTicketTab,
    myTickets, serverMeta, serverPage, setServerPage,
    announcements, announcementsMeta, announcementsPage, setAnnouncementsPage,
    systemStatus, isSystemStatusError,
    isLoading, isError, error, refetch,
  } = useManagerHelpSupportPageState();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearchQuery(searchQuery), 300);
    return () => clearTimeout(timeout);
  }, [searchQuery]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sortField, setSortField] = useState<TicketSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const toggleSort = (field: TicketSortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else { setSortField(null); setSortDirection('asc'); }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredTickets = useMemo(() => {
    const q = debouncedSearchQuery.trim().toLowerCase();
    const normalizedFilter = categoryFilter === 'all' ? 'all' : normalizeHelpSupportCategoryKey(categoryFilter);
    return myTickets.filter((t) => {
      const matchCat = normalizedFilter === 'all' || normalizeHelpSupportCategoryKey(t.category) === normalizedFilter;
      const matchStatus = statusFilter === 'all' || t.status.toLowerCase() === statusFilter.toLowerCase();
      const matchPriority = priorityFilter === 'all' || t.priority.toLowerCase() === priorityFilter.toLowerCase();
      const matchQ =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q);
      return matchCat && matchStatus && matchPriority && matchQ;
    });
  }, [myTickets, debouncedSearchQuery, categoryFilter, statusFilter, priorityFilter]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() !== '' || categoryFilter !== 'all' || statusFilter !== 'all' || priorityFilter !== 'all',
  );

  const sortedTickets = useMemo(() => {
    if (!sortField) return filteredTickets;
    return [...filteredTickets].sort((a, b) => {
      const cmp = String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? ''), undefined, {
        numeric: true,
        sensitivity: 'base',
      });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filteredTickets, sortField, sortDirection]);

  const totalRows = sortedTickets.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginatedTickets = sortedTickets.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  const handleExportCsv = () => {
    const escapeCsvCell = (value: unknown): string => {
      const text = String(value ?? '');
      const safeText = /^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
      return `"${safeText.replace(/"/g, '""')}"`;
    };
    const headers = [
      'Ticket ID', 'Subject', 'Description', 'Category', 'Priority', 'Status',
      'Date', 'Replies Count', 'Resolution Notes', 'Attachment Name',
    ].map(escapeCsvCell).join(',') + '\n';
    const rows = sortedTickets
      .map((t) => [
        t.id, t.subject, t.description ?? '', t.category, t.priority, t.status,
        t.date, t.repliesCount ?? 0, t.resolutionNotes ?? '', t.attachmentName ?? '',
      ].map(escapeCsvCell).join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${headers}${rows}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `support_tickets_${formatHelpSupportLocalIsoDate()}.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(tManagerUi('tickets_exported_csv'), { id: 'manager-support-tickets-export' });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setPriorityFilter('all');
    setPage(0);
  };

  if (isLoading && ticketTab !== 'Create Ticket') {
    return <ManagerSettingsHelpSupportLoadingState />;
  }

  const isPlatformOperational = Boolean(
    systemStatus?.databaseConnected &&
    (systemStatus.services ?? []).every((svc) => svc.status === 'OPERATIONAL'),
  );

  return (
    <div data-testid="manager_settings_help_support-page" className="mgr-page-animate relative space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="mgr-page-title">{tManagerUi('help_support')}</h1>
          <p className="text-sm text-text-secondary mt-1">{tManagerUi('get_assistance_view_docs_and_track_support_tickets')}</p>
        </div>
        {activeTab !== 'Support Tickets' && (
          <button
            type="button"
            data-testid="manager_settings_help_support-btn-raise-ticket"
            onClick={() => { setActiveTab('Support Tickets'); setTicketTab('Create Ticket'); }}
            className="mgr-btn-primary min-h-11 self-start md:self-auto"
          >
            <Plus size={16} /> {tManagerUi('raise_a_ticket')}
          </button>
        )}
      </div>

      <ManagerSettingsHelpSupportTabs tabs={MANAGER_HELP_SUPPORT_TABS} activeTab={activeTab} onSelect={setActiveTab} />

      {isError && (
        <div role="alert" data-testid="manager_settings_help_support-error-banner" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <span>
            {resolveSafeHelpSupportErrorMessage(
              error instanceof HelpSupportApiError ? error.message : undefined,
              error instanceof HelpSupportApiError ? error.statusCode : undefined,
              error instanceof HelpSupportApiError ? error.errorCode : undefined,
              tManagerUi('load_error_banner'),
            )}
          </span>
          <button type="button" onClick={() => void refetch()} className="min-h-11 rounded-lg border border-danger bg-card px-3 py-1 font-semibold text-danger-text hover:opacity-90 cursor-pointer">
            {tManagerUi('retry')}
          </button>
        </div>
      )}

      {isSystemStatusError && !isError && (
        <div role="alert" data-testid="manager_settings_help_support-status-error" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning bg-warning-bg px-4 py-2.5 text-xs text-warning-text">
          <span>{tManagerUi('system_status_error_banner')}</span>
          <button type="button" onClick={() => void refetch()} className="min-h-11 rounded-lg border border-border bg-card px-3 py-1 font-semibold text-text-primary cursor-pointer">
            {tManagerUi('retry')}
          </button>
        </div>
      )}

      {systemStatus && (
        <div data-testid="manager_settings_help_support-status-bar" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 text-xs" aria-label={tManagerUi('platform_status_label')}>
          <span className="font-semibold text-text-primary">
            {tManagerUi('platform_status_label')}:{' '}
            <span className={isPlatformOperational ? 'text-success-text' : 'text-warning-text'}>
              {isPlatformOperational ? tManagerUi('status_operational') : tManagerUi('status_degraded')}
            </span>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {systemStatus.services.map((svc) => (
              <span key={svc.name} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium ${svc.status === 'OPERATIONAL' ? 'bg-success-bg text-success-text' : 'bg-warning-bg text-warning-text'}`}>
                {svc.name}: {svc.status}
              </span>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'Support Tickets' && (
        <div className="motion-safe:transition-all motion-safe:duration-200">
          <div className="flex items-center gap-4 mb-6">
            <button
              type="button"
              data-testid="manager_settings_help_support-tab-my-tickets"
              onClick={() => { setTicketTab('My Tickets'); setPage(0); }}
              aria-pressed={ticketTab === 'My Tickets'}
              className={`min-h-11 pb-2 text-sm font-bold border-b-2 motion-safe:transition-colors cursor-pointer ${ticketTab === 'My Tickets' ? 'border-primary text-text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'}`}
            >
              {tManagerUi('my_tickets')}
            </button>
            <button
              type="button"
              data-testid="manager_settings_help_support-tab-create-ticket"
              onClick={() => setTicketTab('Create Ticket')}
              aria-pressed={ticketTab === 'Create Ticket'}
              className={`min-h-11 pb-2 text-sm font-bold border-b-2 motion-safe:transition-colors cursor-pointer ${ticketTab === 'Create Ticket' ? 'border-primary text-text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'}`}
            >
              {tManagerUi('create_new_ticket')}
            </button>
          </div>

          {ticketTab === 'My Tickets' && (
            <>
              <ManagerSettingsHelpSupportTicketsTable
                filteredTickets={filteredTickets} paginatedTickets={paginatedTickets} totalAllTicketsCount={serverMeta?.total ?? myTickets.length}
                searchQuery={searchQuery} setSearchQuery={(q) => { setSearchQuery(q); setPage(0); }}
                categoryFilter={categoryFilter} setCategoryFilter={(c) => { setCategoryFilter(c); setPage(0); }}
                statusFilter={statusFilter} setStatusFilter={(s) => { setStatusFilter(s); setPage(0); }}
                priorityFilter={priorityFilter} setPriorityFilter={(p) => { setPriorityFilter(p); setPage(0); }}
                hasActiveFilters={hasActiveFilters} onResetFilters={handleResetFilters} onExportCsv={handleExportCsv}
                sortField={sortField} sortDirection={sortDirection} toggleSort={toggleSort} locale={locale}
                totalRows={totalRows} startItem={startItem} endItem={endItem} effectivePage={effectivePage}
                pageCount={pageCount} pageSize={pageSize} setPageSize={setPageSize} setPage={setPage}
                onTicketUpdated={() => void refetch()}
              />
              {serverMeta && serverMeta.totalPages > 1 && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2 text-xs text-text-secondary">
                  <span>{tManagerUi('server_batch_info', { page: serverPage, totalPages: serverMeta.totalPages, total: serverMeta.total })}</span>
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={serverPage <= 1} onClick={() => { setServerPage((p) => Math.max(1, p - 1)); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface px-3 font-semibold text-text-primary disabled:opacity-50 cursor-pointer">{tManagerUi('previous_batch')}</button>
                    <button type="button" disabled={serverPage >= serverMeta.totalPages} onClick={() => { setServerPage((p) => p + 1); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface px-3 font-semibold text-text-primary disabled:opacity-50 cursor-pointer">{tManagerUi('next_batch')}</button>
                  </div>
                </div>
              )}
            </>
          )}

          {ticketTab === 'Create Ticket' && (
            <div className="w-full max-w-4xl mx-auto">
              <div className="mgr-card p-6 sm:p-8 border border-border shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b border-border">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-primary-subtle border border-primary flex items-center justify-center text-text-primary shrink-0 shadow-sm"><LifeBuoy size={22} /></div>
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold text-text-primary">{tManagerUi('raise_a_support_ticket')}</h2>
                      <p className="text-xs sm:text-sm text-text-secondary mt-0.5">{tManagerUi('create_ticket_live_subtitle')}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setTicketTab('My Tickets')} className="mgr-btn-outline min-h-11 text-xs sm:text-sm inline-flex items-center gap-1.5 shrink-0 self-start sm:self-auto py-2 px-3.5 rounded-lg hover:bg-surface-hover cursor-pointer">
                    <ArrowLeft size={14} /><span>{tManagerUi('my_tickets')}</span>
                  </button>
                </div>
                <ManagerSettingsHelpSupportTicketForm onCancel={() => setTicketTab('My Tickets')} />
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'Announcements' && (
        <ManagerSettingsHelpSupportAnnouncements
          announcements={announcements}
          locale={locale}
          page={announcementsPage}
          totalPages={announcementsMeta?.totalPages ?? 1}
          totalCount={announcementsMeta?.total ?? announcements.length}
          onPageChange={setAnnouncementsPage}
        />
      )}
    </div>
  );
}
