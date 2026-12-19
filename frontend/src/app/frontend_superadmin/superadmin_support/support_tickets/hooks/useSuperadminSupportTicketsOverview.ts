// RESPONSIBILITY: TanStack Query server-state hook for support_tickets (<=150 lines, 300ms debounce, scoped keys).
'use client';

import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchSupportTickets } from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import { SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets.query_keys';
import { mapBackendTicketToUi } from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewMappers';
import { readSupportTicketsScope } from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsScope';
import { useSuperadminSupportTicketsMutations } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketsMutations';
import type { SupportTicketsSummaryContract } from '@/app/frontend_superadmin/superadmin_support/support_tickets/schemas/SuperadminSupportTicketsSchema';

export interface UseSuperadminSupportTicketsFilters {
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}

const EMPTY_SUMMARY: SupportTicketsSummaryContract = { total: 0, openCount: 0, slaBreachCount: 0, resolvedCount: 0 };

export function useSuperadminSupportTicketsOverview(filters?: UseSuperadminSupportTicketsFilters) {
  const scope = useMemo(() => readSupportTicketsScope(), []);
  const status = filters?.status ?? 'All';
  const priority = filters?.priority ?? 'all';
  const category = filters?.category ?? 'all';
  const rawSearch = filters?.search ?? '';
  const page = filters?.page ?? 1;
  const limit = filters?.limit ?? 10;

  const [debouncedSearch, setDebouncedSearch] = useState(rawSearch);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(rawSearch.trim()), 300);
    return () => clearTimeout(timer);
  }, [rawSearch]);

  const queryFilters = useMemo(
    () => ({ status, priority, category, search: debouncedSearch, page, limit }),
    [status, priority, category, debouncedSearch, page, limit],
  );

  const ticketsQuery = useQuery({
    queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedList(scope, queryFilters),
    queryFn: () => fetchSupportTickets(queryFilters),
    placeholderData: keepPreviousData,
  });

  const tickets = useMemo(
    () => (ticketsQuery.data?.items ?? []).map((item) => mapBackendTicketToUi(item)),
    [ticketsQuery.data],
  );
  const total = ticketsQuery.data?.total ?? tickets.length;
  const summary: SupportTicketsSummaryContract = useMemo(() => {
    if (ticketsQuery.data?.summary) return ticketsQuery.data.summary;
    return {
      total,
      openCount: tickets.filter((t) => ['Open', 'In-Progress', 'Escalated', 'Reopened'].includes(t.status)).length,
      slaBreachCount: tickets.filter((t) => t.slaBreach).length,
      resolvedCount: tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length,
    };
  }, [ticketsQuery.data?.summary, total, tickets]);

  const mutations = useSuperadminSupportTicketsMutations(scope);
  const error = ticketsQuery.error instanceof Error
    ? ticketsQuery.error.message
    : ticketsQuery.error ? 'Failed to load support tickets' : null;

  return {
    tickets,
    total,
    summary: summary ?? EMPTY_SUMMARY,
    loading: ticketsQuery.isLoading,
    isRefreshing: ticketsQuery.isFetching && !ticketsQuery.isLoading,
    isSaving: mutations.isSaving,
    error,
    reload: () => void ticketsQuery.refetch(),
    handleTransitionTicket: mutations.handleTransitionTicket,
    handleCreateTicket: mutations.handleCreateTicket,
  };
}
