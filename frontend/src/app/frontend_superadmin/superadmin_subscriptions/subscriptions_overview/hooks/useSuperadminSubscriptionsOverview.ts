// RESPONSIBILITY: Own TanStack Query subscription list hydration, server pagination/filtering, lifecycle mutations, and modals for subscriptions overview.
// DATA FLOW: PageClient -> useSuperadminSubscriptionsOverview -> API -> PostgreSQL
'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { extractSuperadminArray, extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchSubscriptionsOverview,
  fetchSubscriptionPlansCatalog,
  createSubscription,
  applySubscriptionAction,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.query_keys';
import {
  SubscriptionOverviewSummarySchema,
  type SubscriptionOverviewSummaryDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import { toast } from 'sonner';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import {
  buildSubscriptionActionPayload,
  buildSubscriptionCreatePayload,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewPayloads';

function normalizeRecord(raw: unknown): SuperadminSubscriptionRecord {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    ...(r as unknown as SuperadminSubscriptionRecord),
    id: String(r.id ?? ''),
    tenant: String(r.tenant ?? r.libraryName ?? 'Library Account'),
    plan: String(r.plan ?? r.planName ?? 'Starter'),
    cycle: (r.displayCycle ?? (String(r.billingCycle ?? '').toUpperCase() === 'YEARLY' ? 'Yearly' : 'Monthly')) as 'Monthly' | 'Yearly',
    status: (r.displayStatus ?? r.status ?? 'Active') as SuperadminSubscriptionRecord['status'],
    mrr: Number(r.mrr ?? 0),
    branchesCount: Number(r.branchesCount ?? 1),
  };
}

export function useSuperadminSubscriptionsOverview() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQueryState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilterState] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedSub, setSelectedSub] = useState<SuperadminSubscriptionRecord | null>(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const actionKeyRef = useRef<string | null>(null);
  const createKeyRef = useRef<string | null>(null);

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

  const setStatusFilter = useCallback((value: string) => {
    setStatusFilterState(value);
    setPage(1);
  }, []);

  const listParams = {
    search: debouncedSearch || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    page,
    limit,
  } as const;

  const listQuery = useQuery({
    queryKey: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.list(listParams),
    queryFn: async () => {
      const res = await fetchSubscriptionsOverview(listParams);
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error(res.message || 'Failed to load subscriptions');
      }
      const obj = extractSuperadminObject(res);
      const rawItems = (obj && Array.isArray(obj.items) ? obj.items : extractSuperadminArray(res)) ?? null;
      if (!rawItems) {
        throw new Error('Failed to load subscriptions');
      }
      const summaryParsed = obj?.summary ? SubscriptionOverviewSummarySchema.safeParse(obj.summary) : null;
      return {
        items: rawItems.map(normalizeRecord),
        total: obj && typeof obj.total === 'number' ? obj.total : rawItems.length,
        summary: summaryParsed?.success ? summaryParsed.data : undefined,
      };
    },
    staleTime: 60_000,
    gcTime: 300_000,
  });

  useEffect(() => {
    if (listQuery.isError) {
      const msg = listQuery.error instanceof Error ? listQuery.error.message : 'Failed to load subscriptions';
      toast.error(msg, { id: 'superadmin-subscriptions-load-error' });
    }
  }, [listQuery.isError, listQuery.error]);

  const plansQuery = useQuery({
    queryKey: [...SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all, 'plans'],
    queryFn: async () => {
      const res = await fetchSubscriptionPlansCatalog();
      const raw = extractSuperadminArray(res) ?? [];
      return raw
        .map((item) => {
          const rec = (item ?? {}) as Record<string, unknown>;
          const name = String(rec.name ?? rec.planName ?? rec.title ?? '').trim();
          if (!name) return null;
          const price =
            typeof rec.monthlyPriceMinor === 'number'
              ? Math.round(rec.monthlyPriceMinor / 100)
              : Number(rec.monthlyPrice ?? rec.price ?? 0);
          const branches = Number(rec.maxBranches ?? rec.branchLimit ?? rec.branches ?? 1);
          return {
            name,
            price: Number.isFinite(price) ? price : 0,
            branches: Number.isFinite(branches) && branches > 0 ? branches : 1,
          };
        })
        .filter((p): p is { name: string; price: number; branches: number } => p !== null);
    },
    enabled: isNewModalOpen,
    staleTime: 120_000,
  });

  const actionMutation = useMutation({
    mutationFn: async (updated: SuperadminSubscriptionRecord) => {
      const key = actionKeyRef.current ?? createIdempotencyKey();
      actionKeyRef.current = key;
      const actionPayload = buildSubscriptionActionPayload(updated);
      const res = await applySubscriptionAction(actionPayload, key);
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error(res.message || 'Failed to update subscription');
      }
      return updated;
    },
    onSuccess: (updated) => {
      actionKeyRef.current = null;
      setIsActionModalOpen(false);
      toast.message(`Updated subscription lifecycle for ${updated.tenant}`, {
        id: 'superadmin:superadmin_subscriptions:SuperadminSubscriptionsOverviewPageClient:feedback',
      });
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all });
    },
    onError: (err, updated) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update subscription', {
        id: `superadmin-subscription-update-error:${updated.id}`,
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (newSub: SuperadminSubscriptionRecord) => {
      const key = createKeyRef.current ?? createIdempotencyKey();
      createKeyRef.current = key;
      const createPayload = buildSubscriptionCreatePayload(newSub);
      const res = await createSubscription(createPayload, key);
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error(res.message || 'Failed to provision subscription');
      }
      return newSub;
    },
    onSuccess: (newSub) => {
      createKeyRef.current = null;
      toast.message(`Provisioned new subscription for ${newSub.tenant}`, {
        id: 'superadmin:superadmin_subscriptions:SuperadminSubscriptionsOverviewPageClient:feedback',
      });
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to provision subscription', {
        id: 'superadmin-subscription-create-error',
      });
    },
  });

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_subscriptions:SuperadminSubscriptionsOverviewPageClient:feedback' });
  }, []);

  const handleOpenAction = useCallback((sub: SuperadminSubscriptionRecord) => {
    setSelectedSub(sub);
    setIsActionModalOpen(true);
  }, []);

  const handleOpenHistory = useCallback((sub: SuperadminSubscriptionRecord) => {
    setSelectedSub(sub);
    setIsHistoryModalOpen(true);
  }, []);

  const handleSaveAction = useCallback(
    (updated: SuperadminSubscriptionRecord) => {
      actionMutation.mutate(updated);
    },
    [actionMutation],
  );

  const handleCreateSubscription = useCallback(
    (newSub: SuperadminSubscriptionRecord) => {
      createMutation.mutate(newSub);
    },
    [createMutation],
  );

  const subscribers = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? 0;
  const summary: SubscriptionOverviewSummaryDto | undefined = listQuery.data?.summary;

  return {
    subscribers,
    filteredSubscribers: subscribers,
    total,
    summary,
    page,
    limit,
    setPage,
    setLimit: (next: number) => {
      setLimit(next);
      setPage(1);
    },
    loading: listQuery.isPending,
    isRefreshing: listQuery.isFetching,
    errorMessage: listQuery.isError
      ? listQuery.error instanceof Error
        ? listQuery.error.message
        : 'Failed to load subscriptions'
      : null,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    selectedSub,
    isActionModalOpen,
    setIsActionModalOpen,
    isNewModalOpen,
    setIsNewModalOpen,
    isHistoryModalOpen,
    setIsHistoryModalOpen,
    planCatalog: plansQuery.data ?? [],
    plansLoading: plansQuery.isPending,
    showToast,
    handleOpenAction,
    handleOpenHistory,
    handleSaveAction,
    handleCreateSubscription,
    refetch: listQuery.refetch,
  };
}
