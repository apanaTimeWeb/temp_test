'use client';

import { toast } from 'sonner';
import SuperadminSupportTicketsOverviewSemanticTable from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsOverviewSemanticTable';
import { useState, useCallback, useMemo, useEffect } from 'react';
import { SuperadminSupportTicketsPagination } from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsPagination';
import { SuperadminSupportTicketsSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsSectionErrorBoundary';
import { useSuperadminSupportTicketsOverview } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketsOverview';
import SuperadminSupportTicketsListSkeleton from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsListSkeleton';
import type { SuperadminSupportTicket, SuperadminSupportTicketsFilter } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';
import { SUPERADMIN_SUPPORT_TICKETS_FILTERS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import { fetchAllSupportTickets } from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import { formatFirstResponseDuration, mapBackendTicketToUi } from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewMappers';
import { buildSuperadminSupportTicketsPreviewCsv, downloadSuperadminSupportTicketsPreviewCsv, filterSuperadminSupportTickets } from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewUtilities';
import { downloadSuperadminSupportTicketsExcel, printSuperadminSupportTicketsRoster } from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewExportUtils';
import SuperadminSupportTicketsOverviewDetailPanel from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsOverviewDetailPanel';
import SuperadminSupportTicketsOverviewKpiCards from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsOverviewKpiCards';
import SuperadminSupportTicketsCreateModal from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsCreateModal';
import { useSupportTicketsColumns } from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsColumns';
import SuperadminSupportTicketsHeroControls from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsHeroControls';
import { useTranslations } from 'next-intl';

export default function SuperadminSupportTicketsOverviewPageClient() {
  const t = useTranslations('SUPERADMIN_SUPPORT_TICKETS');
  const [filter, setFilter] = useState<SuperadminSupportTicketsFilter>('All');
  const [urlStateReady, setUrlStateReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selected, setSelected] = useState<SuperadminSupportTicket | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const { tickets, total, summary, loading, isRefreshing, error, reload, handleTransitionTicket, handleCreateTicket } =
    useSuperadminSupportTicketsOverview({ status: filter, priority: priorityFilter, category: categoryFilter, search: searchQuery, page, limit });

  useEffect(() => {
    const allowed: SuperadminSupportTicketsFilter[] = ['All', ...SUPERADMIN_SUPPORT_TICKETS_FILTERS.filter((item) => item !== 'All')];
    const requested = new URLSearchParams(window.location.search).get('status');
    setFilter(allowed.includes(requested as SuperadminSupportTicketsFilter) ? (requested as SuperadminSupportTicketsFilter) : 'All');
    setUrlStateReady(true);
    const handlePopState = () => {
      const value = new URLSearchParams(window.location.search).get('status');
      setFilter(allowed.includes(value as SuperadminSupportTicketsFilter) ? (value as SuperadminSupportTicketsFilter) : 'All');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!urlStateReady) return;
    const url = new URL(window.location.href);
    if (filter === 'All') url.searchParams.delete('status');
    else url.searchParams.set('status', filter);
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }, [filter, urlStateReady]);

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_support:SuperadminSupportTicketsOverviewPageClient:feedback' });
  }, []);

  const handleSave = useCallback(
    (updated: SuperadminSupportTicket) => {
      void handleTransitionTicket(updated, (savedTicket) => {
        setSelected(savedTicket);
        showToast(`Updated support ticket ${savedTicket.id}`);
      });
    },
    [handleTransitionTicket, showToast],
  );

  const runFullExport = useCallback(
    async (mode: 'csv' | 'excel' | 'print') => {
      if (isExporting) return;
      setIsExporting(true);
      try {
        const result = await fetchAllSupportTickets({ status: filter, priority: priorityFilter, category: categoryFilter, search: searchQuery });
        const rows = result.items.map((raw) => mapBackendTicketToUi(raw));
        if (mode === 'csv') downloadSuperadminSupportTicketsPreviewCsv(buildSuperadminSupportTicketsPreviewCsv(rows));
        else if (mode === 'excel') downloadSuperadminSupportTicketsExcel(rows, 'superadmin_support_tickets.xls');
        else printSuperadminSupportTicketsRoster(rows, 'Helpdesk Support Tickets');
        const suffix = result.truncated ? ' (cap reached)' : '';
        showToast(`Exported ${rows.length} of ${result.total} support ticket(s)${suffix}`);
      } catch {
        toast.error(t('COPY.EXPORT_FAILED'), { id: 'superadmin:support_tickets:export-error' });
      } finally {
        setIsExporting(false);
      }
    },
    [isExporting, filter, priorityFilter, categoryFilter, searchQuery, showToast, t],
  );

  const filtered = useMemo(() => {
    let result = filterSuperadminSupportTickets(tickets, filter);
    if (priorityFilter !== 'all') result = result.filter((tkt) => tkt.priority.toLowerCase() === priorityFilter.toLowerCase());
    if (categoryFilter !== 'all') result = result.filter((tkt) => tkt.category.toLowerCase() === categoryFilter.toLowerCase());
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter((tkt) =>
        [tkt.id, tkt.subject, tkt.tenant, tkt.assignee, tkt.desc, tkt.contact ?? ''].some((val) => val.toLowerCase().includes(q)),
      );
    }
    return result;
  }, [tickets, filter, priorityFilter, categoryFilter, searchQuery]);

  const hasActiveFilters = Boolean(searchQuery || priorityFilter !== 'all' || categoryFilter !== 'all' || filter !== 'All');
  const resetAllFilters = () => { setSearchQuery(''); setPriorityFilter('all'); setCategoryFilter('all'); setFilter('All'); setPage(1); };
  const colDefs = useSupportTicketsColumns({ t, setSelected, showToast });
  const slaCompliance = typeof summary.slaCompliancePercent === 'number'
    ? summary.slaCompliancePercent
    : summary.total > 0 ? Math.round(((summary.total - summary.slaBreachCount) / summary.total) * 100) : null;

  if (loading && tickets.length === 0) return <SuperadminSupportTicketsListSkeleton />;

  return (
    <div className="w-full max-w-full min-w-0 space-y-4 pb-8">
      {error && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <span>{t('COPY.SUPPORT_TICKETS_LOAD_ERROR')}</span>
          <button type="button" onClick={reload} className="shrink-0 min-h-11 rounded-lg border border-danger-border bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer">
            {t('COPY.RETRY')}
          </button>
        </div>
      )}
      {selected && <SuperadminSupportTicketsOverviewDetailPanel key={selected.id} tkt={selected} onClose={() => setSelected(null)} onSave={handleSave} />}
      {showCreateModal && (
        <SuperadminSupportTicketsCreateModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onCreateTicket={(newTicket) => {
            void handleCreateTicket(newTicket, (savedTicket) => {
              setShowCreateModal(false);
              showToast(`Support Ticket ${savedTicket.id} created successfully for ${savedTicket.tenant}`);
            });
          }}
        />
      )}

      <SuperadminSupportTicketsHeroControls
        t={t}
        searchQuery={searchQuery} setSearchQuery={(val) => { setSearchQuery(val); setPage(1); }}
        priorityFilter={priorityFilter} setPriorityFilter={(val) => { setPriorityFilter(val); setPage(1); }}
        categoryFilter={categoryFilter} setCategoryFilter={(val) => { setCategoryFilter(val); setPage(1); }}
        filter={filter} setFilter={(val) => { setFilter(val); setPage(1); }}
        hasActiveFilters={hasActiveFilters} resetAllFilters={resetAllFilters}
        onOpenCreate={() => setShowCreateModal(true)}
        onRefresh={reload} isRefreshing={isRefreshing} isExporting={isExporting}
        exportSampleTickets={() => void runFullExport('csv')}
        exportSampleTicketsExcel={() => void runFullExport('excel')}
        printTicketsRoster={() => void runFullExport('print')}
      />

      <SuperadminSupportTicketsSectionErrorBoundary sectionName="Support Tickets KPIs">
        <SuperadminSupportTicketsOverviewKpiCards
          openCount={summary.openCount}
          slaBreachCount={summary.slaBreachCount}
          avgResponse={formatFirstResponseDuration(summary.avgFirstResponseMinutes)}
          totalCount={summary.total}
          resolvedCount={summary.resolvedCount}
          slaCompliancePercent={slaCompliance}
        />
      </SuperadminSupportTicketsSectionErrorBoundary>

      <SuperadminSupportTicketsSectionErrorBoundary sectionName="Support Tickets Table">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-card space-y-4">
          <SuperadminSupportTicketsOverviewSemanticTable rowData={filtered} columnDefs={colDefs} pagination={false} hideFilter onRowClick={setSelected} />
          <SuperadminSupportTicketsPagination
            page={Math.max(0, page - 1)} pageSize={limit} totalItems={total}
            onPageChange={(nextPage) => setPage(nextPage + 1)}
            onPageSizeChange={(nextLimit) => { setLimit(nextLimit); setPage(1); }}
            itemLabel="support tickets"
          />
        </div>
      </SuperadminSupportTicketsSectionErrorBoundary>
    </div>
  );
}
