// RESPONSIBILITY: Own server-filtered active subscribers hydration, session-scoped cache keys, and WhatsApp dispatch mutations via TanStack Query v5.
// DATA FLOW: PageClient -> useSuperadminSubscriptionsActiveSubscribers -> API -> PostgreSQL
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import {
  dispatchSubscribersWhatsapp,
  fetchActiveSubscribers,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.api';
import {
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS,
  type ActiveSubscribersQueryScope,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.query_keys';
import { useSuperadminSubscriptionsActiveSubscribersUrlState } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/hooks/useSuperadminSubscriptionsActiveSubscribersUrlState';
import type {
  ActiveSubscribersSummaryDto,
  BulkWhatsappDispatchRequestDto,
  BulkWhatsappDispatchResponseDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/schemas/SuperadminSubscriptionsActiveSubscribersSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';

function readSessionScope(): ActiveSubscribersQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminSubscriptionsActiveSubscribers() {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const urlState = useSuperadminSubscriptionsActiveSubscribersUrlState();
  const [isBulkWhatsAppOpen, setIsBulkWhatsAppOpen] = useState(false);
  const dispatchKeyRef = useRef<string | null>(null);
  const scope = useMemo(() => readSessionScope(), []);

  const subscribersQuery = useQuery({
    queryKey: SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.scopedList(scope, urlState.queryFilters),
    queryFn: () => fetchActiveSubscribers(urlState.queryFilters),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    gcTime: 300_000,
  });

  useEffect(() => {
    if (subscribersQuery.isError) {
      const msg =
        subscribersQuery.error instanceof Error && subscribersQuery.error.message.trim()
          ? subscribersQuery.error.message
          : t('COPY.ERROR_LOAD_ACTIVE_SUBSCRIBERS');
      toast.error(msg, { id: 'superadmin-active-subscribers-load-error' });
    }
  }, [subscribersQuery.isError, subscribersQuery.error, t]);

  const dispatchMutation = useMutation({
    mutationFn: async (payload: BulkWhatsappDispatchRequestDto) => {
      const key = dispatchKeyRef.current ?? createIdempotencyKey();
      dispatchKeyRef.current = key;
      return dispatchSubscribersWhatsapp(payload, key);
    },
    onSuccess: (result) => {
      dispatchKeyRef.current = null;
      toast.success(
        t('COPY.TOAST_WA_BATCH_SUCCESS', {
          dispatched: result.dispatchedCount,
          skipped: result.skippedCount,
        }),
        { id: 'superadmin:active_subscribers:whatsapp-dispatch' },
      );
    },
    onError: (err) => {
      const msg = err instanceof Error && err.message.trim() ? err.message : t('COPY.ERROR_WA_BATCH_FAILED');
      toast.error(msg, { id: 'superadmin:active_subscribers:whatsapp-dispatch-error' });
    },
  });

  const subs: SuperadminSubscriptionRecord[] = subscribersQuery.data?.items ?? [];
  const total = subscribersQuery.data?.total ?? 0;
  const summary: ActiveSubscribersSummaryDto | undefined = subscribersQuery.data?.summary;

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_subscriptions:ActiveSubscribers:feedback' });
  }, []);

  const errorMessage = subscribersQuery.isError
    ? subscribersQuery.error instanceof Error && subscribersQuery.error.message.trim()
      ? subscribersQuery.error.message
      : t('COPY.ERROR_LOAD_ACTIVE_SUBSCRIBERS')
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
    page: urlState.page,
    limit: urlState.limit,
    setPage: urlState.setPage,
    setLimit: urlState.setLimit,
    loading: subscribersQuery.isPending,
    isRefreshing: subscribersQuery.isFetching,
    errorMessage,
    searchQuery: urlState.searchQuery,
    setSearchQuery: urlState.setSearchQuery,
    planFilter: urlState.planFilter,
    setPlanFilter: urlState.setPlanFilter,
    statusFilter: urlState.statusFilter,
    setStatusFilter: urlState.setStatusFilter,
    cycleFilter: urlState.cycleFilter,
    setCycleFilter: urlState.setCycleFilter,
    isBulkWhatsAppOpen,
    setIsBulkWhatsAppOpen,
    hasActiveFilters: urlState.hasActiveFilters,
    resetFilters: urlState.resetFilters,
    showToast,
    refetch: subscribersQuery.refetch,
    dispatchWhatsappBatch,
    isDispatchingWhatsapp: dispatchMutation.isPending,
  };
}
