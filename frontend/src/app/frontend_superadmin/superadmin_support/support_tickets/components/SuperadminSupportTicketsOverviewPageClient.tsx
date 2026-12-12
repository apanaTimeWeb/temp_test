'use client';

import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
/** Responsibility: renders the superadmin_support overview route UI; the module Main remains a thin composition boundary. */
/** Data-Flow: canonical route -> SuperadminSupportTicketsOverviewPageClient -> feature-local sample fixtures and local UI state -> preview rendering; no persistence is claimed. */
import SuperadminSupportTicketsOverviewSemanticTable from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsOverviewSemanticTable';
import { useState, useCallback, useMemo, useEffect } from 'react';
import {
  fetchSupportTickets,
  createSupportTicket,
  transitionSupportTicket,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import { SUPERADMIN_SUPPORT_TICKETS_FIXTURES } from '@/app/frontend_superadmin/superadmin_support/support_tickets/mocks/fixtures/SuperadminSupportTicketsOverviewMockFixtures';
import type { SuperadminSupportTicket, SuperadminSupportTicketsFilter } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';
import { SUPERADMIN_SUPPORT_TICKETS_FILTERS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import { buildSuperadminSupportTicketsPreviewCsv, downloadSuperadminSupportTicketsPreviewCsv, filterSuperadminSupportTickets } from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewUtilities';
import {
  downloadSuperadminSupportTicketsExcel,
  printSuperadminSupportTicketsRoster
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewExportUtils';
import SuperadminSupportTicketsOverviewDetailPanel from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsOverviewDetailPanel';
import SuperadminSupportTicketsOverviewKpiCards from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsOverviewKpiCards';
import SuperadminSupportTicketsCreateModal from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsCreateModal';
import { useSupportTicketsColumns } from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsColumns';
import SuperadminSupportTicketsHeroControls from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsHeroControls';
import { useTranslations } from 'next-intl';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

function mapBackendTicketToUi(
  raw: Record<string, unknown>,
  fallback?: Partial<SuperadminSupportTicket>,
): SuperadminSupportTicket {
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : undefined;
  const age =
    typeof raw.age === 'string'
      ? raw.age
      : createdAt
        ? new Date(createdAt).toLocaleDateString()
        : (fallback?.age ?? 'Just now');
  const escalatedTo = raw.escalatedTo as SuperadminSupportTicket['escalation'] extends infer E
    ? E extends { escalatedTo?: infer T }
      ? T
      : never
    : never;
  const resolutionNotes = typeof raw.resolutionNotes === 'string' ? raw.resolutionNotes : undefined;

  return {
    ...(fallback ?? {}),
    id: String(raw.id ?? fallback?.id ?? ''),
    subject: String(raw.subject ?? fallback?.subject ?? ''),
    tenant: String(raw.tenantName ?? raw.tenant ?? fallback?.tenant ?? 'Unknown Tenant'),
    priority: (raw.priority ?? fallback?.priority ?? 'Medium') as SuperadminSupportTicket['priority'],
    status: (raw.status ?? fallback?.status ?? 'Open') as SuperadminSupportTicket['status'],
    category: (raw.category ?? fallback?.category ?? 'Technical issue') as SuperadminSupportTicket['category'],
    assignee: String(raw.assignee ?? fallback?.assignee ?? 'Unassigned'),
    slaBreach: typeof raw.slaBreach === 'boolean' ? raw.slaBreach : Boolean(fallback?.slaBreach),
    age,
    replies: typeof raw.replies === 'number' ? raw.replies : (fallback?.replies ?? 0),
    hasAttachment: typeof raw.hasAttachment === 'boolean' ? raw.hasAttachment : Boolean(fallback?.hasAttachment),
    desc: String(raw.desc ?? fallback?.desc ?? raw.subject ?? ''),
    escalation: escalatedTo
      ? { ...(fallback?.escalation ?? {}), isEscalated: true, escalatedTo }
      : fallback?.escalation,
    resolution: resolutionNotes
      ? { ...(fallback?.resolution ?? {}), notes: resolutionNotes }
      : fallback?.resolution,
  };
}

export default function SuperadminSupportTicketsOverviewPageClient() {
  const t = useTranslations('SUPERADMIN_SUPPORT_TICKETS');
  const [tickets, setTickets] = useState<SuperadminSupportTicket[]>(() =>
    isFrontendDemoModeEnabled() ? SUPERADMIN_SUPPORT_TICKETS_FIXTURES : [],
  );

  useEffect(() => {
    let active = true;
    void fetchSupportTickets().then((res) => {
      if (!active) return;
      if (!res.success) {
        if (!isFrontendDemoModeEnabled()) {
          toast.error(res.message || 'Failed to load support tickets', {
            id: 'superadmin:support_tickets:load-error',
          });
        }
        return;
      }
      const items = extractSuperadminArray(res);
      if (items) {
        setTickets(items.map((item) => mapBackendTicketToUi((item ?? {}) as Record<string, unknown>)));
      }
    }).catch((err) => {
      if (!isFrontendDemoModeEnabled()) {
        toast.error(err instanceof Error ? err.message : 'Failed to load support tickets', {
          id: 'superadmin:support_tickets:load-error',
        });
      }
    });
    return () => { active = false; };
  }, []);
  const [filter, setFilter] = useState<SuperadminSupportTicketsFilter>('All');
  const [urlStateReady, setUrlStateReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selected, setSelected] = useState<SuperadminSupportTicket | null>(null);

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
      const transitionPayload: Record<string, unknown> = {
        status: updated.status,
        ...(updated.escalation?.escalatedTo ? { escalatedTo: updated.escalation.escalatedTo } : {}),
        ...(updated.resolution?.notes ? { resolutionNotes: updated.resolution.notes } : {}),
      };
      void transitionSupportTicket(updated.id, transitionPayload)
        .then((res) => {
          if (!res.success) {
            toast.error(res.message || 'Failed to update ticket', {
              id: 'superadmin:support_tickets:update-error',
            });
            return;
          }
          setTickets((current) => current.map((ticket) => (ticket.id === updated.id ? updated : ticket)));
          setSelected(updated);
          showToast(`Updated support ticket ${updated.id}`);
        })
        .catch((err) => {
          toast.error(err instanceof Error ? err.message : 'Failed to update ticket', {
            id: 'superadmin:support_tickets:update-error',
          });
        });
    },
    [showToast]
  );

  const handleCloseDetail = useCallback(() => setSelected(null), []);

  const exportSampleTickets = () => {
    downloadSuperadminSupportTicketsPreviewCsv(buildSuperadminSupportTicketsPreviewCsv(tickets));
    showToast(t('COPY.DOWNLOADED_A_SAMPLE_SUPPORT_TICKET_CSV_ONLY_NO_LIVE_TICKET_DATA_WAS_EXPORTED'));
  };

  const filtered = useMemo(() => {
    let result = filterSuperadminSupportTickets(tickets, filter);
    if (priorityFilter !== 'all') {
      result = result.filter((tkt) => tkt.priority.toLowerCase() === priorityFilter.toLowerCase());
    }
    if (categoryFilter !== 'all') {
      result = result.filter((tkt) => tkt.category.toLowerCase() === categoryFilter.toLowerCase());
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter((tkt) => {
        const matchesId = tkt.id.toLowerCase().includes(q);
        const matchesSubj = tkt.subject.toLowerCase().includes(q);
        const matchesTenant = tkt.tenant.toLowerCase().includes(q);
        const matchesAssignee = tkt.assignee.toLowerCase().includes(q);
        const matchesDesc = tkt.desc.toLowerCase().includes(q);
        const matchesContact = tkt.contact ? tkt.contact.toLowerCase().includes(q) : false;
        return matchesId || matchesSubj || matchesTenant || matchesAssignee || matchesDesc || matchesContact;
      });
    }
    return result;
  }, [tickets, filter, priorityFilter, categoryFilter, searchQuery]);

  const hasActiveFilters = Boolean(searchQuery || priorityFilter !== 'all' || categoryFilter !== 'all' || filter !== 'All');
  const resetAllFilters = () => {
    setSearchQuery('');
    setPriorityFilter('all');
    setCategoryFilter('all');
    setFilter('All');
  };

  const exportSampleTicketsExcel = () => {
    downloadSuperadminSupportTicketsExcel(filtered, 'superadmin_support_tickets.xls');
    showToast(`Exported ${filtered.length} ticket(s) to Excel (.xls)`);
  };

  const printTicketsRoster = () => {
    printSuperadminSupportTicketsRoster(filtered, 'Helpdesk Support Tickets');
    showToast(`Prepared ${filtered.length} ticket(s) for printing`);
  };

  const colDefs = useSupportTicketsColumns({ t, setSelected, showToast });
  const openCount = useMemo(() => tickets.filter((ticket) => ticket.status === 'Open').length, [tickets]);
  const slaBreachCount = useMemo(() => tickets.filter((ticket) => ticket.slaBreach).length, [tickets]);

  return (
    <div className="w-full max-w-full min-w-0 space-y-4 pb-8">
      {selected && <SuperadminSupportTicketsOverviewDetailPanel key={selected.id} tkt={selected} onClose={handleCloseDetail} onSave={handleSave} />}
      {showCreateModal && (
        <SuperadminSupportTicketsCreateModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onCreateTicket={(newTicket) => {
            const payload = {
              libraryId: newTicket.tenant.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lib-default',
              tenantName: newTicket.tenant.trim(),
              category: newTicket.category,
              priority: newTicket.priority,
              subject: newTicket.subject.trim(),
            };
            void createSupportTicket(payload)
              .then((res) => {
                if (!res.success) {
                  toast.error(res.message || 'Failed to create support ticket', {
                    id: 'superadmin:support_tickets:create-error',
                  });
                  return;
                }
                const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
                const savedTicket = mapBackendTicketToUi(raw ?? {}, newTicket);
                setTickets((prev) => [savedTicket, ...prev]);
                setShowCreateModal(false);
                void fetchSupportTickets().then((listRes) => {
                  const items = extractSuperadminArray(listRes);
                  if (items) {
                    setTickets(items.map((item) => mapBackendTicketToUi((item ?? {}) as Record<string, unknown>)));
                  }
                }).catch(() => undefined);
                showToast(`Support Ticket ${savedTicket.id} created successfully for ${savedTicket.tenant}`);
              })
              .catch((err) => {
                toast.error(err instanceof Error ? err.message : 'Failed to create support ticket', {
                  id: 'superadmin:support_tickets:create-error',
                });
              });
          }}
        />
      )}

      <SuperadminSupportTicketsHeroControls
        t={t}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        priorityFilter={priorityFilter}
        setPriorityFilter={setPriorityFilter}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        filter={filter}
        setFilter={setFilter}
        hasActiveFilters={hasActiveFilters}
        resetAllFilters={resetAllFilters}
        onOpenCreate={() => setShowCreateModal(true)}
        exportSampleTickets={exportSampleTickets}
        exportSampleTicketsExcel={exportSampleTicketsExcel}
        printTicketsRoster={printTicketsRoster}
      />

      <SuperadminSupportTicketsOverviewKpiCards
        openCount={openCount}
        slaBreachCount={slaBreachCount}
        avgResponse="1.8 hrs"
        totalCount={tickets.length}
      />

      <div className="rounded-2xl border border-indigo-500/20 bg-white dark:bg-[#090d26]/80 p-4 shadow-xl">
        <SuperadminSupportTicketsOverviewSemanticTable
          rowData={filtered}
          columnDefs={colDefs}
          pagination={true}
          paginationPageSize={10}
          onRowClick={setSelected}
        />
      </div>
    </div>
  );
}
