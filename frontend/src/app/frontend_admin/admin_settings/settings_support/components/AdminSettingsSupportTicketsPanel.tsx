'use client';

// RESPONSIBILITY: AdminSupportTicketsPanel component owned by admin_support; responsibility folder: admin_support_components_sections.

import AdminSupportCreateTicketForm from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportCreateTicketForm';
import { AdminSettingsSupportKpiGrid } from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportKpiGrid';
import {
  useAdminSupportTicketDetail,
  useAdminSupportTicketsData,
  type LiveSupportTicketItem,
  type SupportTicketPriority,
} from '@/app/frontend_admin/admin_settings/settings_support/hooks/useAdminSettingsSupportData';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import {
  Clock,
  Eye,
  Mail,
  MessageSquare,
  PhoneCall,
  Plus,
  Search,
  Ticket,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

const PRIORITY_BADGE_MAP: Record<
  SupportTicketPriority,
  { key: 'PRIORITY_CRITICAL' | 'PRIORITY_HIGH' | 'PRIORITY_MEDIUM' | 'PRIORITY_LOW'; cls: string }
> = {
  critical: { key: 'PRIORITY_CRITICAL', cls: 'border-danger bg-danger-bg text-danger-text' },
  high: { key: 'PRIORITY_HIGH', cls: 'border-danger bg-danger-bg text-danger-text' },
  medium: { key: 'PRIORITY_MEDIUM', cls: 'border-warning bg-warning-bg text-warning-text' },
  low: { key: 'PRIORITY_LOW', cls: 'border-border bg-card text-text-secondary' },
};

const CATEGORY_LOCALE_MAP: Record<string, 'CATEGORY_BUG' | 'CATEGORY_FEATURE' | 'CATEGORY_BILLING' | 'CATEGORY_OTHER'> = {
  bug: 'CATEGORY_BUG',
  feature: 'CATEGORY_FEATURE',
  billing: 'CATEGORY_BILLING',
  other: 'CATEGORY_OTHER',
};

function getStatusLabelKey(ticket: LiveSupportTicketItem) {
  if (ticket.rawStatus === 'IN_PROGRESS') return 'TICKET_STATUS_IN_PROGRESS' as const;
  if (ticket.rawStatus === 'CLOSED') return 'TICKET_STATUS_CLOSED' as const;
  return ticket.status === 'resolved' ? ('TICKET_RESOLVED' as const) : ('TICKET_OPEN' as const);
}

export default function AdminSupportTicketsPanel() {
  const t = useTranslations('ADMIN_SUPPORT');
  const { selectedBranchId } = useAdminBranch();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | 'open' | 'resolved'>('status', 'all', { validValues: ['all', 'open', 'resolved'] });
  const { tickets, isLoading, isError, error, reload } = useAdminSupportTicketsData(selectedBranchId);
  const {
    ticket: detailTicket,
    isLoading: isDetailLoading,
    isError: isDetailError,
    error: detailError,
    reload: reloadDetail,
  } = useAdminSupportTicketDetail(selectedTicketId);

  const kpis = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((ticket) => ticket.status === 'open').length,
      resolved: tickets.filter((ticket) => ticket.status === 'resolved').length,
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const matchesStatus = statusFilter === 'all' || ticket.status === statusFilter;
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        query === '' ||
        ticket.id.toLowerCase().includes(query) ||
        ticket.ticketCode.toLowerCase().includes(query) ||
        ticket.subject.toLowerCase().includes(query) ||
        ticket.category.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [tickets, searchQuery, statusFilter]);

  useEffect(() => {
    setPage(0);
  }, [searchQuery, statusFilter, selectedBranchId]);

  const paginatedTickets = useMemo(() => {
    const start = page * pageSize;
    return filteredTickets.slice(start, start + pageSize);
  }, [filteredTickets, page, pageSize]);

  const activeDetailTicket = detailTicket ?? tickets.find((item) => item.id === selectedTicketId) ?? null;

  const formatCategory = (rawCategory: string) => {
    const mapped = CATEGORY_LOCALE_MAP[rawCategory.trim().toLowerCase()];
    return mapped ? t(mapped) : rawCategory;
  };

  if (showCreateForm) {
    return (
      <AdminSupportCreateTicketForm
        onCancel={() => {
          setShowCreateForm(false);
          reload();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <AdminSettingsSupportKpiGrid total={kpis.total} open={kpis.open} resolved={kpis.resolved} />

      <section
        className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5"
        aria-labelledby="admin-support-tickets-title"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 id="admin-support-tickets-title" className="text-lg font-bold text-text-primary flex items-center gap-2">
              <Ticket size={18} className="text-primary" aria-hidden="true" />
              <span>{t('TICKETS_TITLE')}</span>
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {t('TICKETS_SUBTITLE')}
            </p>
          </div>
          <button
            type="button"
            data-testid="admin_support-AdminSettingsSupportMain-control-002"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover shadow-card motion-safe:transition-colors cursor-pointer self-start sm:self-auto"
            onClick={() => setShowCreateForm(true)}
          >
            <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>{t('CREATE_TICKET')}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-semibold motion-safe:transition-colors cursor-pointer border ${
                statusFilter === 'all'
                  ? 'bg-primary-subtle border-border-focus text-primary'
                  : 'bg-surface-highlight border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              {t('FILTER_ALL')} ({kpis.total})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('open')}
              className={`inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-semibold motion-safe:transition-colors cursor-pointer border ${
                statusFilter === 'open'
                  ? 'bg-warning-bg border-warning text-warning-text'
                  : 'bg-surface-highlight border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              {t('TICKET_OPEN')} ({kpis.open})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('resolved')}
              className={`inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-semibold motion-safe:transition-colors cursor-pointer border ${
                statusFilter === 'resolved'
                  ? 'bg-success-bg border-success text-success-text'
                  : 'bg-surface-highlight border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              {t('TICKET_RESOLVED')} ({kpis.resolved})
            </button>
          </div>

          <div className="relative min-w-0 w-full sm:min-w-[220px] sm:w-auto">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input
              maxLength={100}
              type="text"
              placeholder={t('SEARCH_TICKETS_PLACEHOLDER')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border bg-input pl-8 pr-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none"
            />
          </div>
        </div>

        {isError && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
            <span>{error instanceof Error ? error.message : t('LOAD_TICKETS_ERROR')}</span>
            <button type="button" onClick={() => void reload()} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover">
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
              <article
                key={ticket.id}
                className="flex flex-col gap-3.5 rounded-2xl border border-border bg-surface-highlight p-4 sm:p-5 motion-safe:transition-colors hover:border-border-focus hover:bg-surface-hover shadow-card sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle border border-border-focus text-primary mt-0.5"
                    aria-hidden="true"
                  >
                    <Ticket size={18} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-sm text-text-primary">{ticket.subject}</h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-micro font-semibold tracking-wide uppercase ${
                          ticket.status === 'open'
                            ? 'border-warning bg-warning-bg text-warning-text'
                            : 'border-success bg-success-bg text-success-text'
                        }`}
                      >
                        {t(getStatusLabelKey(ticket))}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-text-secondary font-mono">
                      <span className="font-semibold text-text-primary">#{ticket.ticketCode || ticket.id}</span>
                      <span className="font-sans text-text-secondary">
                        {t('FIELD_CATEGORY')}:{' '}
                        <span className="text-text-primary font-medium">{formatCategory(ticket.category)}</span>
                      </span>
                      <span
                        className={`font-sans rounded-full px-2 py-0.5 border text-micro font-semibold ${priorityBadge.cls}`}
                      >
                        {t('FIELD_PRIORITY')}: {t(priorityBadge.key)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap shrink-0 items-center justify-between sm:justify-end gap-3 text-xs text-text-secondary pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-card px-3 py-1.5 border border-border text-text-primary font-medium">
                    <MessageSquare size={13} strokeWidth={2} aria-hidden="true" className="text-primary" />
                    <span>
                      {ticket.replies} {t('REPLIES')}
                    </span>
                  </span>
                  <span className="font-mono text-text-secondary flex items-center gap-1 text-micro">
                    <Clock size={12} className="text-text-secondary" aria-hidden="true" />
                    <span>{ticket.date}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover hover:border-border-focus motion-safe:transition-colors cursor-pointer"
                  >
                    <Eye size={13} aria-hidden="true" />
                    <span>{t('VIEW_TICKET_DETAILS')}</span>
                  </button>
                </div>
              </article>
            );
          })}
          {!isLoading && filteredTickets.length === 0 && (
            <div className="p-8 text-center text-xs text-text-secondary rounded-xl border border-dashed border-border">
              {t('TICKETS_EMPTY')}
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
          <div className="h-11 w-11 rounded-2xl bg-primary-subtle border border-border-focus flex items-center justify-center text-primary shrink-0">
            <PhoneCall size={20} aria-hidden="true" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <span>{t('HOTLINE_TITLE')}</span>
              <span className="text-micro font-semibold text-success-text bg-success-bg border border-success px-2 py-0.5 rounded-full">
                {t('HOTLINE_BADGE')}
              </span>
            </h4>
            <p className="text-xs text-text-secondary mt-0.5">
              {t('HOTLINE_DESCRIPTION')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="mailto:support@smartlibrary.com"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
          >
            <Mail size={13} aria-hidden="true" />
            <span>{t('EMAIL_DESK')}</span>
          </a>
        </div>
      </div>

      <Dialog open={Boolean(selectedTicketId)} onOpenChange={(open) => { if (!open) setSelectedTicketId(null); }}>
        <DialogContent className="space-y-4 rounded-2xl border border-border bg-overlay text-text-primary p-6 shadow-dialog max-w-lg">
          <DialogTitle className="text-base font-bold text-text-primary">
            {activeDetailTicket ? `#${activeDetailTicket.ticketCode || activeDetailTicket.id} — ${activeDetailTicket.subject}` : t('TICKET_DETAIL_TITLE')}
          </DialogTitle>
          <DialogDescription className="text-xs text-text-secondary">
            {t('TICKET_DETAIL_TITLE')}
          </DialogDescription>

          {isDetailLoading && !activeDetailTicket && (
            <div role="status" className="rounded-xl border border-border bg-surface-highlight p-4 text-xs text-text-secondary">
              {t('TICKET_DETAIL_LOADING')}
            </div>
          )}

          {isDetailError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text">
              <span>{detailError instanceof Error ? detailError.message : t('TICKET_DETAIL_ERROR')}</span>
              <button type="button" onClick={() => void reloadDetail()} className="rounded-lg border border-danger bg-card px-2.5 py-1 font-semibold">
                {t('RETRY')}
              </button>
            </div>
          )}

          {activeDetailTicket && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-surface-highlight p-4 text-xs">
              <div>
                <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_CATEGORY')}</dt>
                <dd className="mt-1 font-medium text-text-primary">{formatCategory(activeDetailTicket.category)}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_PRIORITY')}</dt>
                <dd className="mt-1 font-medium text-text-primary">{t(PRIORITY_BADGE_MAP[activeDetailTicket.priority].key)}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_CREATED_AT')}</dt>
                <dd className="mt-1 font-mono text-text-primary">{activeDetailTicket.date}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('ESCALATED_REFERENCE')}</dt>
                <dd className="mt-1 font-mono text-text-primary">{displayValue(activeDetailTicket.superadminTicketId)}</dd>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-border">
                <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_DESCRIPTION')}</dt>
                <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-text-primary bg-card p-3 rounded-lg border border-border">
                  {displayValue(activeDetailTicket.description)}
                </dd>
              </div>
            </dl>
          )}

          <DialogFooter className="flex justify-end pt-2 border-t border-border">
            <button
              type="button"
              onClick={() => setSelectedTicketId(null)}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
            >
              {t('CLOSE')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
