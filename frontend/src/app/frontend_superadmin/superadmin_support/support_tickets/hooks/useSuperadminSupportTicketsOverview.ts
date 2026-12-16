// RESPONSIBILITY: TanStack Query server-state hook for support_tickets (paginated listing, debounced filters, and idempotent mutations).
// FLOW: SuperadminSupportTicketsOverviewPageClient -> useSuperadminSupportTicketsOverview -> superadmin_support_tickets_overview.api.ts

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  createSupportTicket,
  transitionSupportTicket,
  fetchSupportTickets,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import { SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets.query_keys';
import {
  buildSupportTicketCreatePayload,
  buildSupportTicketTransitionPayload,
  mapBackendTicketToUi,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsOverviewMappers';
import type { SuperadminSupportTicket } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';
import type { SupportTicketsSummaryContract } from '@/app/frontend_superadmin/superadmin_support/support_tickets/schemas/SuperadminSupportTicketsSchema';

export interface UseSuperadminSupportTicketsFilters {
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}

const EMPTY_SUMMARY: SupportTicketsSummaryContract = {
  total: 0,
  openCount: 0,
  slaBreachCount: 0,
  resolvedCount: 0,
};

export function useSuperadminSupportTicketsOverview(filters?: UseSuperadminSupportTicketsFilters) {
  const queryClient = useQueryClient();
  const status = filters?.status ?? 'All';
  const priority = filters?.priority ?? 'all';
  const category = filters?.category ?? 'all';
  const rawSearch = filters?.search ?? '';
  const page = filters?.page ?? 1;
  const limit = filters?.limit ?? 10;

  const [debouncedSearch, setDebouncedSearch] = useState(rawSearch);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(rawSearch.trim()), 250);
    return () => clearTimeout(timer);
  }, [rawSearch]);

  const queryFilters = useMemo(
    () => ({
      status,
      priority,
      category,
      search: debouncedSearch,
      page,
      limit,
    }),
    [status, priority, category, debouncedSearch, page, limit],
  );

  const ticketsQuery = useQuery({
    queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.list(queryFilters),
    queryFn: () => fetchSupportTickets(queryFilters),
    placeholderData: keepPreviousData,
  });

  const tickets = useMemo(
    () => (ticketsQuery.data?.items ?? []).map((item) => mapBackendTicketToUi(item)),
    [ticketsQuery.data],
  );

  const total = ticketsQuery.data?.total ?? tickets.length;
  const summary: SupportTicketsSummaryContract = useMemo(() => {
    if (ticketsQuery.data?.summary) {
      return ticketsQuery.data.summary;
    }
    return {
      total,
      openCount: tickets.filter((ticket) =>
        ['Open', 'In-Progress', 'Escalated', 'Reopened'].includes(ticket.status),
      ).length,
      slaBreachCount: tickets.filter((ticket) => ticket.slaBreach).length,
      resolvedCount: tickets.filter((ticket) => ticket.status === 'Resolved' || ticket.status === 'Closed').length,
    };
  }, [ticketsQuery.data?.summary, total, tickets]);

  const idempotencyRef = useRef<{ action: string; key: string } | null>(null);
  const getIdempotencyKey = useCallback((action: string) => {
    if (idempotencyRef.current?.action === action) {
      return idempotencyRef.current.key;
    }
    const key = createIdempotencyKey();
    idempotencyRef.current = { action, key };
    return key;
  }, []);

  const clearIdempotencyKey = useCallback((action: string) => {
    if (idempotencyRef.current?.action === action) {
      idempotencyRef.current = null;
    }
  }, []);

  const transitionMutation = useMutation({
    mutationFn: async (updated: SuperadminSupportTicket) => {
      const actionKey = `transition:${updated.id}`;
      const idempotencyKey = getIdempotencyKey(actionKey);
      const res = await transitionSupportTicket(
        updated.id,
        buildSupportTicketTransitionPayload(updated),
        idempotencyKey,
      );
      return { res, updated, actionKey };
    },
    onSuccess: async ({ res, updated, actionKey }) => {
      clearIdempotencyKey(actionKey);
      const savedTicket = mapBackendTicketToUi(res.ticket, updated);
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.lists() });
      return savedTicket;
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update support ticket', {
        id: 'superadmin:support_tickets:update-error',
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (newTicket: SuperadminSupportTicket) => {
      const actionKey = 'create';
      const idempotencyKey = getIdempotencyKey(actionKey);
      const res = await createSupportTicket(
        buildSupportTicketCreatePayload(newTicket),
        idempotencyKey,
      );
      return { res, newTicket, actionKey };
    },
    onSuccess: async ({ actionKey }) => {
      clearIdempotencyKey(actionKey);
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.lists() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to create support ticket', {
        id: 'superadmin:support_tickets:create-error',
      });
    },
  });

  const handleTransitionTicket = useCallback(
    async (
      updated: SuperadminSupportTicket,
      onSuccess?: (savedTicket: SuperadminSupportTicket) => void,
    ) => {
      try {
        const result = await transitionMutation.mutateAsync(updated);
        const savedTicket = mapBackendTicketToUi(result.res.ticket, updated);
        onSuccess?.(savedTicket);
      } catch {
        // Error surfaced via mutation onError toast
      }
    },
    [transitionMutation],
  );

  const handleCreateTicket = useCallback(
    async (
      newTicket: SuperadminSupportTicket,
      onSuccess?: (savedTicket: SuperadminSupportTicket) => void,
    ) => {
      try {
        const result = await createMutation.mutateAsync(newTicket);
        const savedTicket = mapBackendTicketToUi(result.res.ticket, newTicket);
        onSuccess?.(savedTicket);
      } catch {
        // Error surfaced via mutation onError toast
      }
    },
    [createMutation],
  );

  const error =
    ticketsQuery.error instanceof Error
      ? ticketsQuery.error.message
      : ticketsQuery.error
        ? 'Failed to load support tickets'
        : null;

  return {
    tickets,
    total,
    summary: summary ?? EMPTY_SUMMARY,
    loading: ticketsQuery.isLoading,
    isRefreshing: ticketsQuery.isFetching && !ticketsQuery.isLoading,
    isSaving: transitionMutation.isPending || createMutation.isPending,
    error,
    reload: () => void ticketsQuery.refetch(),
    handleTransitionTicket,
    handleCreateTicket,
  };
}
