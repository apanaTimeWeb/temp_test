'use client';
// RESPONSIBILITY: AdminSupportTicketsPanel component owned by admin_support; responsibility folder: admin_support_components_sections.

import AdminSupportCreateTicketForm from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportCreateTicketForm';
import { AdminSettingsSupportKpiGrid } from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportKpiGrid';
import { AdminSettingsSupportTicketDetailDialog } from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportTicketDetailDialog';
import {
  useAdminSupportTicketDetail,
  useAdminSupportTicketsData,
  type LiveSupportTicketItem,
  type SupportTicketPriority,
} from '@/app/frontend_admin/admin_settings/settings_support/hooks/useAdminSettingsSupportData';
import { resolveAdminSettingsSupportErrorMessage } from '@/app/frontend_admin/admin_settings/settings_support/utils/resolveAdminSettingsSupportErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { Clock, Eye, Mail, MessageSquare, Plus, Search, Ticket } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

const PRIORITY_BADGE_MAP: Record<
  SupportTicketPriority,
  { key: 'PRIORITY_CRITICAL' | 'PRIORITY_HIGH' | 'PRIORITY_MEDIUM' | 'PRIORITY_LOW'; cls: string }
> = {
  critical: { key: 'PRIORITY_CRITICAL', cls: 'border-danger bg-danger-bg text-danger-text' },
  high: { key: 'PRIORITY_HIGH', cls: 'border-danger bg-danger-bg text-danger-text' },
  medium: { key: 'PRIORITY_MEDIUM', cls: 'border-warning bg-warning-bg text-warning-text' },
  low: { key: 'PRIORITY_LOW', cls: 'border-border bg-card text-text-secondary' },
};

const CATEGORY_LOCALE_MAP: Record<string, 'CATEGORY_BUG' | 'CATEGORY_FEATURE' | 'CATEGORY_BILLING' | 'CATEGORY_TECHNICAL' | 'CATEGORY_ACCOUNT' | 'CATEGORY_GENERAL' | 'CATEGORY_OTHER'> = {
  bug: 'CATEGORY_BUG',
  feature: 'CATEGORY_FEATURE',
  billing: 'CATEGORY_BILLING',
  technical: 'CATEGORY_TECHNICAL',
  account: 'CATEGORY_ACCOUNT',
  general: 'CATEGORY_GENERAL',
  other: 'CATEGORY_OTHER',
};

function getStatusLabelKey(ticket: LiveSupportTicketItem) {
  if (ticket.rawStatus === 'IN_PROGRESS') return 'TICKET_STATUS_IN_PROGRESS' as const;
  if (ticket.rawStatus === 'CLOSED') return 'TICKET_STATUS_CLOSED' as const;
  return ticket.status === 'resolved' ? ('TICKET_RESOLVED' as const) : ('TICKET_OPEN' as const);
}

export default function AdminSupportTicketsPanel() {
  const t = useTranslations('ADMIN_SUPPORT');
  const hasKey = (key: string) => typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0]);
  const { selectedBranchId } = useAdminBranch();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [page, setPage] = useAdminApplicationInfrastructureUrlQueryState<number>('page', 0);
  const [pageSize, setPageSize] = useAdminApplicationInfrastructureUrlQueryState<number>('pageSize', 10, { validValues: [10, 20, 50, 100] });
  const [urlSearchQuery, setUrlSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [searchInput, setSearchInput] = useState(urlSearchQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearchQuery);
  const prevUrlSearchRef = useRef(urlSearchQuery);
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | 'open' | 'resolved'>('status', 'all', { validValues: ['all', 'open', 'resolved'] });
  const { tickets, isLoading, isError, error, reload } = useAdminSupportTicketsData(selectedBranchId);
  const { ticket: detailTicket, isLoading: isDetailLoading, isError: isDetailError, error: detailError, reload: reloadDetail } = useAdminSupportTicketDetail(selectedTicketId, selectedBranchId);

  useEffect(() => {
    if (prevUrlSearchRef.current !== urlSearchQuery) {
      prevUrlSearchRef.current = urlSearchQuery;
      setSearchInput(urlSearchQuery);
      setDebouncedSearch(urlSearchQuery);
    }
  }, [urlSearchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      if (searchInput !== prevUrlSearchRef.current) {
        prevUrlSearchRef.current = searchInput;
        setUrlSearchQuery(searchInput);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, setUrlSearchQuery]);

  const kpis = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter((ticket) => ticket.status === 'open').length,
    resolved: tickets.filter((ticket) => ticket.status === 'resolved').length,
  }), [tickets]);

  const filteredTickets = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return tickets.filter((ticket) =>
      (statusFilter === 'all' || ticket.status === statusFilter) &&
      (query === '' || ticket.id.toLowerCase().includes(query) || ticket.ticketCode.toLowerCase().includes(query) || ticket.subject.toLowerCase().includes(query) || ticket.category.toLowerCase().includes(query)),
    );
  }, [tickets, debouncedSearch, statusFilter]);

  const prevFilterSigRef = useRef(`${debouncedSearch}|${statusFilter}|${selectedBranchId}`);
  const pageRef = useRef(page);
  pageRef.current = page;
  useEffect(() => {
    const nextSig = `${debouncedSearch}|${statusFilter}|${selectedBranchId}`;
    if (prevFilterSigRef.current !== nextSig) {
      prevFilterSigRef.current = nextSig;
      if (pageRef.current !== 0) setPage(0);
    }
  }, [debouncedSearch, statusFilter, selectedBranchId, setPage]);

  const paginatedTickets = useMemo(() => filteredTickets.slice(page * pageSize, (page + 1) * pageSize), [filteredTickets, page, pageSize]);
  const activeDetailTicket = detailTicket ?? tickets.find((item) => item.id === selectedTicketId) ?? null;
  const formatCategory = (rawCategory: string) => {
    const mapped = CATEGORY_LOCALE_MAP[rawCategory.trim().toLowerCase()];
    return mapped ? t(mapped) : rawCategory;
  };

  if (showCreateForm) {
    return <AdminSupportCreateTicketForm onCancel={() => { setShowCreateForm(false); void reload(); }} />;
  }

  return (
    <div className="space-y-6">
      <AdminSettingsSupportKpiGrid total={kpis.total} open={kpis.open} resolved={kpis.resolved} />

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5" aria-labelledby="admin-support-tickets-title">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 id="admin-support-tickets-title" className="text-lg font-bold text-text-primary flex items-center gap-2">
              <Ticket size={18} className="text-primary-text" aria-hidden="true" />
              <span>{t('TICKETS_TITLE')}</span>
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">{t('TICKETS_SUBTITLE')}</p>
          </div>
          <button
            type="button"
            data-testid="admin_support-AdminSettingsSupportMain-control-002"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card motion-safe:transition-colors cursor-pointer self-start sm:self-auto"
            onClick={() => setShowCreateForm(true)}
          >
            <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>{t('CREATE_TICKET')}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div role="tablist" aria-label={t('TICKETS_TITLE')} className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'all', label: `${t('FILTER_ALL')} (${kpis.total})`, activeCls: 'bg-primary-subtle border-border-focus text-primary-text' },
              { id: 'open', label: `${t('TICKET_OPEN')} (${kpis.open})`, activeCls: 'bg-warning-bg border-warning text-warning-text' },
              { id: 'resolved', label: `${t('TICKET_RESOLVED')} (${kpis.resolved})`, activeCls: 'bg-success-bg border-success text-success-text' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                data-testid={`admin_support-ticket-tab-${tab.id}`}
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer border ${
                  statusFilter === tab.id ? tab.activeCls : 'bg-surface-highlight border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-0 w-full sm:min-w-56 sm:w-auto">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input id="adm-settings-support-tickets-panel-search-input" name="adm-settings-support-tickets-panel-search-input"
              maxLength={100}
              type="text"
              data-testid="admin_support-ticket-search-input"
              aria-label={t('SEARCH_TICKETS_PLACEHOLDER')}
              placeholder={t('SEARCH_TICKETS_PLACEHOLDER')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border bg-input ps-8 pe-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
        </div>

        {isError && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
            <span>{resolveAdminSettingsSupportErrorMessage(error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('LOAD_TICKETS_ERROR') })}</span>
            <button type="button" data-testid="admin_support-tickets-retry" onClick={() => void reload()} className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              {t('RETRY')}
            </button>
          </div>
        )}

        {isLoading && filteredTickets.length === 0 && (
          <div role="status" className="rounded-xl border border-border bg-surface-highlight p-6 text-center text-sm text-text-secondary">
            {t('LOADING_TICKETS')}
          </div>
        )}

        <div className="space-y-3">
          {paginatedTickets.map((ticket) => {
            const priorityBadge = PRIORITY_BADGE_MAP[ticket.priority];
            return (
              <article key={ticket.id} className="flex flex-col gap-3.5 rounded-2xl border border-border bg-surface-highlight p-4 sm:p-5 motion-safe:transition-colors hover:border-border-focus hover:bg-surface-hover shadow-card sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle border border-border-focus text-primary-text mt-0.5" aria-hidden="true">
                    <Ticket size={18} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-sm text-text-primary">{ticket.subject}</h3>
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide uppercase ${ticket.status === 'open' ? 'border-warning bg-warning-bg text-warning-text' : 'border-success bg-success-bg text-success-text'}`}>
                        {t(getStatusLabelKey(ticket))}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-text-secondary font-mono">
                      <span className="font-semibold text-text-primary">#{ticket.ticketCode || ticket.id}</span>
                      <span className="font-sans text-text-secondary">{t('FIELD_CATEGORY')}: <span className="text-text-primary font-medium">{formatCategory(ticket.category)}</span></span>
                      <span className={`font-sans rounded-full px-2 py-0.5 border text-xs font-semibold ${priorityBadge.cls}`}>{t('FIELD_PRIORITY')}: {t(priorityBadge.key)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap shrink-0 items-center justify-between sm:justify-end gap-3 text-xs text-text-secondary pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-card px-3 py-1.5 border border-border text-text-primary font-medium">
                    <MessageSquare size={13} strokeWidth={2} aria-hidden="true" className="text-primary-text" />
                    <span>{ticket.replies} {t('REPLIES')}</span>
                  </span>
                  <span className="font-mono text-text-secondary flex items-center gap-1 text-xs">
                    <Clock size={12} className="text-text-secondary" aria-hidden="true" />
                    <span>{ticket.date}</span>
                  </span>
                  <button
                    type="button"
                    data-testid={`admin_support-ticket-view-${ticket.id}`}
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover hover:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
                  >
                    <Eye size={13} aria-hidden="true" />
                    <span>{t('VIEW_TICKET_DETAILS')}</span>
                  </button>
                </div>
              </article>
            );
          })}
          {!isLoading && filteredTickets.length === 0 && (
            <div data-testid="admin_support-tickets-empty" className="p-8 text-center text-xs text-text-secondary rounded-xl border border-dashed border-border">
              {tickets.length === 0 && debouncedSearch.trim() === '' && statusFilter === 'all'
                ? (hasKey('TICKETS_EMPTY_NONE') ? t('TICKETS_EMPTY_NONE' as Parameters<typeof t>[0]) : 'No support tickets submitted yet.')
                : t('TICKETS_EMPTY')}
            </div>
          )}
        </div>

        {filteredTickets.length > 0 && (
          <AdminTablePagination
            id="admin-support-tickets-page-size"
            page={page}
            pageSize={pageSize}
            totalRows={filteredTickets.length}
            totalCount={filteredTickets.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            labels={{
              showing: t('PAGINATION_SHOWING'),
              of: t('PAGINATION_OF'),
              results: t('PAGINATION_RESULTS'),
              rowsPerPage: t('PAGINATION_ROWS_PER_PAGE'),
              previous: t('PAGINATION_PREVIOUS'),
              next: t('PAGINATION_NEXT'),
              page: t('PAGINATION_PAGE'),
            }}
          />
        )}
      </section>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-primary-subtle border border-border-focus flex items-center justify-center text-primary-text shrink-0">
            <Mail size={20} aria-hidden="true" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <span>{t('HOTLINE_TITLE')}</span>
              <span className="text-xs font-semibold text-success-text bg-success-bg border border-success px-2 py-0.5 rounded-full">{t('HOTLINE_BADGE')}</span>
            </h4>
            <p className="text-xs text-text-secondary mt-0.5">{t('HOTLINE_DESCRIPTION')}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a href="mailto:support@smartlibrary.com" data-testid="admin_support-email-desk" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
            <Mail size={13} aria-hidden="true" />
            <span>{t('EMAIL_DESK')}</span>
          </a>
        </div>
      </div>

      <AdminSettingsSupportTicketDetailDialog
        open={Boolean(selectedTicketId)}
        activeDetailTicket={activeDetailTicket}
        isDetailLoading={isDetailLoading}
        isDetailError={isDetailError}
        detailError={detailError}
        priorityBadgeMap={PRIORITY_BADGE_MAP}
        formatCategory={formatCategory}
        onClose={() => setSelectedTicketId(null)}
        onRetry={() => void reloadDetail()}
        onStatusChanged={() => { void reload(); void reloadDetail(); }}
      />
    </div>
  );
}
