// RESPONSIBILITY: Compose URL state, modal state, queries, and mutations for subscriptions_overview (<= 150 lines).
'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { getCurrentUser } from '@/lib/auth';
import type {
  BulkWhatsappDispatchRequestDto,
  SubscriptionOverviewSummaryDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { useSuperadminSubscriptionsOverviewUrlState } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewUrlState';
import { useSuperadminSubscriptionsOverviewQueries } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewQueries';
import { useSuperadminSubscriptionsOverviewMutations } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewMutations';

export function useSuperadminSubscriptionsOverview() {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const urlState = useSuperadminSubscriptionsOverviewUrlState();
  const [selectedSub, setSelectedSub] = useState<SuperadminSubscriptionRecord | null>(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isBulkWhatsAppOpen, setIsBulkWhatsAppOpen] = useState(false);

  const queryScope = useMemo(() => {
    const user = typeof window !== 'undefined' ? getCurrentUser('superadmin') : null;
    return {
      userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
      tenantId: typeof user?.tenantId === 'string' ? user.tenantId : 'platform',
      branchId: typeof user?.branchId === 'string' ? user.branchId : null,
    };
  }, []);

  const { listQuery, plansQuery, librariesQuery } = useSuperadminSubscriptionsOverviewQueries(
    {
      search: urlState.debouncedSearch || undefined,
      status: urlState.statusFilter !== 'all' ? urlState.statusFilter : undefined,
      plan: urlState.planFilter !== 'all' ? urlState.planFilter : undefined,
      cycle: urlState.cycleFilter !== 'all' ? urlState.cycleFilter : undefined,
      page: urlState.page,
      limit: urlState.limit,
    },
    isNewModalOpen || isActionModalOpen,
    queryScope,
  );

  const { actionMutation, createMutation, whatsappMutation, resetActionIntentKey, resetCreateIntentKey } =
    useSuperadminSubscriptionsOverviewMutations({
      onActionSuccess: () => setIsActionModalOpen(false),
      onCreateSuccess: () => setIsNewModalOpen(false),
    });

  // Effect contract: surface list fetch failures via a single deduplicated toast.
  useEffect(() => {
    if (!listQuery.isError) return;
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
    toast.error(isOnline ? t('COPY.ERROR_LOAD_FAILED') : t('COPY.ERROR_NETWORK'), {
      id: 'superadmin-subscriptions-load-error',
    });
  }, [listQuery.isError, t]);

  const showToast = useCallback((msg: string, id?: string) => {
    toast.message(msg, { id: id ?? 'superadmin-subscriptions-overview-feedback' });
  }, []);

  const handleOpenAction = useCallback((sub: SuperadminSubscriptionRecord) => {
    resetActionIntentKey();
    setSelectedSub(sub);
    setIsActionModalOpen(true);
  }, [resetActionIntentKey]);

  const handleOpenNewModal = useCallback(() => {
    resetCreateIntentKey();
    setIsNewModalOpen(true);
  }, [resetCreateIntentKey]);

  const handleOpenHistory = useCallback((sub: SuperadminSubscriptionRecord) => {
    setSelectedSub(sub);
    setIsHistoryModalOpen(true);
  }, []);

  const handleSaveAction = useCallback(
    (updated: SuperadminSubscriptionRecord, reason?: string) => actionMutation.mutate({ updated, reason }),
    [actionMutation],
  );

  const handleCreateSubscription = useCallback(
    (newSub: SuperadminSubscriptionRecord) => createMutation.mutate(newSub),
    [createMutation],
  );

  const handleDispatchWhatsappBatch = useCallback(
    (payload: BulkWhatsappDispatchRequestDto) => whatsappMutation.mutateAsync(payload),
    [whatsappMutation],
  );

  const subscribers = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? 0;
  const summary: SubscriptionOverviewSummaryDto | undefined = listQuery.data?.summary;
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

  return {
    subscribers, filteredSubscribers: subscribers, total, summary,
    page: urlState.page, limit: urlState.limit, setPage: urlState.setPage, setLimit: urlState.setLimit,
    loading: listQuery.isPending, isRefreshing: listQuery.isFetching,
    errorMessage: listQuery.isError ? (isOnline ? t('COPY.ERROR_LOAD_FAILED') : t('COPY.ERROR_NETWORK')) : null,
    searchQuery: urlState.searchQuery, setSearchQuery: urlState.setSearchQuery,
    statusFilter: urlState.statusFilter, setStatusFilter: urlState.setStatusFilter,
    planFilter: urlState.planFilter, setPlanFilter: urlState.setPlanFilter,
    cycleFilter: urlState.cycleFilter, setCycleFilter: urlState.setCycleFilter,
    selectedSub, isActionModalOpen, setIsActionModalOpen, isNewModalOpen, setIsNewModalOpen, handleOpenNewModal,
    isHistoryModalOpen, setIsHistoryModalOpen, isBulkWhatsAppOpen, setIsBulkWhatsAppOpen,
    planCatalog: plansQuery.data ?? [], plansLoading: plansQuery.isPending, plansError: plansQuery.isError,
    libraryCatalog: librariesQuery.data ?? [], librariesLoading: librariesQuery.isPending, librariesError: librariesQuery.isError,
    isCreating: createMutation.isPending, isUpdating: actionMutation.isPending, isDispatchingWhatsapp: whatsappMutation.isPending,
    showToast, handleOpenAction, handleOpenHistory, handleSaveAction, handleCreateSubscription, handleDispatchWhatsappBatch,
    refetch: listQuery.refetch,
  };
}
