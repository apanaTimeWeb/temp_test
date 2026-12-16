// RESPONSIBILITY: Own server-filtered active subscribers hydration, pagination, and WhatsApp dispatch mutations via TanStack Query v5.
// DATA FLOW: PageClient -> useSuperadminSubscriptionsActiveSubscribers -> API -> PostgreSQL
'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  dispatchSubscribersWhatsapp,
  fetchActiveSubscribers,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.api';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.query_keys';
import type {
  ActiveSubscribersSummaryDto,
  BulkWhatsappDispatchRequestDto,
  BulkWhatsappDispatchResponseDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/schemas/SuperadminSubscriptionsActiveSubscribersSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';

export function useSuperadminSubscriptionsActiveSubscribers() {
  const [searchQuery, setSearchQueryState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [planFilter, setPlanFilterState] = useState('all');
  const [statusFilter, setStatusFilterState] = useState('all');
  const [cycleFilter, setCycleFilterState] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [isBulkWhatsAppOpen, setIsBulkWhatsAppOpen] = useState(false);
  const dispatchKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const setSearchQuery = useCallback((value: string) => {
    setSearchQueryState(value);
    setPage(1);
  }, []);

  const setPlanFilter = useCallback((value: string) => {
    setPlanFilterState(value);
    setPage(1);
  }, []);

  const setStatusFilter = useCallback((value: string) => {
    setStatusFilterState(value);
    setPage(1);
  }, []);

  const setCycleFilter = useCallback((value: string) => {
    setCycleFilterState(value);
    setPage(1);
  }, []);

  const normalizedStatus: 'ALL' | 'Paid' | 'Due Soon' | 'Overdue' =
    statusFilter === 'Paid' || statusFilter === 'Due Soon' || statusFilter === 'Overdue'
      ? statusFilter
      : 'ALL';
  const normalizedCycle: 'ALL' | 'Monthly' | 'Yearly' =
    cycleFilter === 'Monthly' || cycleFilter === 'Yearly' ? cycleFilter : 'ALL';

  const queryFilters = {
    search: debouncedSearch || undefined,
    plan: planFilter,
    status: normalizedStatus,
    cycle: normalizedCycle,
    page,
    limit,
  } as const;

  const subscribersQuery = useQuery({
    queryKey: SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.list(queryFilters),
    queryFn: () => fetchActiveSubscribers(queryFilters),
    staleTime: 60_000,
    gcTime: 300_000,
  });

  useEffect(() => {
    if (subscribersQuery.isError) {
      const msg =
        subscribersQuery.error instanceof Error
          ? subscribersQuery.error.message
          : 'Failed to load active subscribers';
      toast.error(msg, { id: 'superadmin-active-subscribers-load-error' });
    }
  }, [subscribersQuery.isError, subscribersQuery.error]);

  const dispatchMutation = useMutation({
    mutationFn: async (payload: BulkWhatsappDispatchRequestDto) => {
      const key = dispatchKeyRef.current ?? createIdempotencyKey();
      dispatchKeyRef.current = key;
      return dispatchSubscribersWhatsapp(payload, key);
    },
    onSuccess: (result) => {
      dispatchKeyRef.current = null;
      toast.success(
        `Recorded WhatsApp campaign batch (${result.dispatchedCount} eligible, ${result.skippedCount} skipped).`,
        { id: 'superadmin:active_subscribers:whatsapp-dispatch' },
      );
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to record WhatsApp dispatch.', {
        id: 'superadmin:active_subscribers:whatsapp-dispatch-error',
      });
    },
  });

  const subs: SuperadminSubscriptionRecord[] = subscribersQuery.data?.items ?? [];
  const total = subscribersQuery.data?.total ?? 0;
  const summary: ActiveSubscribersSummaryDto | undefined = subscribersQuery.data?.summary;

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_subscriptions:ActiveSubscribers:feedback' });
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQueryState('');
    setDebouncedSearch('');
    setPlanFilterState('all');
    setStatusFilterState('all');
    setCycleFilterState('all');
    setPage(1);
  }, []);

  const hasActiveFilters =
    searchQuery !== '' || planFilter !== 'all' || statusFilter !== 'all' || cycleFilter !== 'all';

  const errorMessage = subscribersQuery.isError
    ? subscribersQuery.error instanceof Error
      ? subscribersQuery.error.message
      : 'Failed to load active subscribers'
    : null;

  const dispatchWhatsappBatch = useCallback(
    async (payload: BulkWhatsappDispatchRequestDto): Promise<BulkWhatsappDispatchResponseDto> =>
      dispatchMutation.mutateAsync(payload),
    [dispatchMutation],
  );

  return {
    subs,
    filteredSubs: subs,
    total,
    summary,
    page,
    limit,
    setPage,
    setLimit: (nextLimit: number) => {
      setLimit(nextLimit);
      setPage(1);
    },
    loading: subscribersQuery.isPending,
    isRefreshing: subscribersQuery.isFetching,
    errorMessage,
    searchQuery,
    setSearchQuery,
    planFilter,
    setPlanFilter,
    statusFilter,
    setStatusFilter,
    cycleFilter,
    setCycleFilter,
    isBulkWhatsAppOpen,
    setIsBulkWhatsAppOpen,
    hasActiveFilters,
    resetFilters,
    showToast,
    refetch: subscribersQuery.refetch,
    dispatchWhatsappBatch,
    isDispatchingWhatsapp: dispatchMutation.isPending,
  };
}
