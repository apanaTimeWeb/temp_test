// RESPONSIBILITY: Own server-filtered pricing catalog queries, session-scoped cache keys, and idempotent create/update mutations.
// DATA FLOW: PageClient -> useSuperadminPlansPricingCatalog -> API -> backend /api/v1/superadmin/plans/catalog
'use client';

import { useCallback, useMemo, useRef } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import {
  createPricingPlan,
  fetchPricingPlans,
  updatePricingPlan,
  type SuperadminPlansPricingCatalogCreatePayload,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api';
import {
  SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS,
  type PlansPricingCatalogQueryScope,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.query_keys';
import { useSuperadminPlansPricingCatalogUrlState } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogUrlState';
import type { PricingCatalogPaginationMeta } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/schemas/SuperadminPlansPricingCatalogPlanSchema';
import type {
  SuperadminSubscriptionPlan,
  SuperadminSubscriptionPlanFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';
import {
  buildPlanCreatePayload,
  mapDtoToPlan,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogMappers';
import { PlansCatalogRequestError } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogError';

function readSessionScope(): PlansPricingCatalogQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminPlansPricingCatalog() {
  const queryClient = useQueryClient();
  const idempotencyKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const urlState = useSuperadminPlansPricingCatalogUrlState();
  const scope = useMemo(() => readSessionScope(), []);

  const { data: catalogEnvelope, isPending, isFetching, error, refetch } = useQuery({
    queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.scopedList(scope, urlState.queryFilters),
    queryFn: async () => {
      const res = await fetchPricingPlans(urlState.queryFilters);
      if (!res.success) throw new Error('PLANS_CATALOG_LOAD_ERROR');
      return res;
    },
    placeholderData: keepPreviousData,
  });

  const plans = useMemo(() => {
    const rawList = Array.isArray(catalogEnvelope?.data) ? catalogEnvelope.data : [];
    return rawList.map(mapDtoToPlan);
  }, [catalogEnvelope]);

  const meta: PricingCatalogPaginationMeta = useMemo(
    () =>
      catalogEnvelope?.meta ?? {
        total: plans.length,
        page: urlState.page,
        limit: urlState.limit,
        totalPages: Math.max(1, Math.ceil(plans.length / urlState.limit)),
        hasNextPage: false,
        hasPrevPage: urlState.page > 1,
      },
    [catalogEnvelope?.meta, plans.length, urlState.page, urlState.limit],
  );

  const createMutation = useMutation({
    mutationFn: async ({ payload, key }: { payload: SuperadminPlansPricingCatalogCreatePayload; key: string }) => {
      const res = await createPricingPlan(payload, key);
      if (!res.success) throw new PlansCatalogRequestError('PLANS_CATALOG_CREATE_ERROR', res.statusCode, res.errorCode);
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.scopedAll(scope) });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
      key,
      rev,
    }: {
      id: string;
      payload: Partial<SuperadminPlansPricingCatalogCreatePayload>;
      key: string;
      rev: number;
    }) => {
      const res = await updatePricingPlan(id, payload, key, rev);
      if (!res.success) throw new PlansCatalogRequestError('PLANS_CATALOG_UPDATE_ERROR', res.statusCode, res.errorCode);
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.scopedAll(scope) });
    },
  });

  const savePlan = useCallback(
    async (
      formValues: SuperadminSubscriptionPlanFormValues,
      editPlan: (SuperadminSubscriptionPlan & { revision?: number }) | null,
    ) => {
      const payload = buildPlanCreatePayload(formValues, editPlan ? editPlan.isPopular : false);
      const sig = JSON.stringify({ op: editPlan ? 'UPDATE' : 'CREATE', id: editPlan?.id ?? null, rev: editPlan?.revision ?? 0, payload });
      if (idempotencyKeyRef.current?.sig !== sig) {
        idempotencyKeyRef.current = { sig, key: createIdempotencyKey() };
      }
      const key = idempotencyKeyRef.current.key;
      if (editPlan) {
        await updateMutation.mutateAsync({ id: editPlan.id, payload, key, rev: editPlan.revision ?? 0 });
      } else {
        await createMutation.mutateAsync({ payload, key });
      }
      idempotencyKeyRef.current = null;
      return payload.name;
    },
    [createMutation, updateMutation],
  );

  return {
    plans,
    meta,
    summary: catalogEnvelope?.summary ?? null,
    page: urlState.page,
    setPage: urlState.setPage,
    searchQuery: urlState.searchQuery,
    setSearchQuery: urlState.setSearchQuery,
    tierFilter: urlState.tierFilter,
    setTierFilter: urlState.setTierFilter,
    hasActiveFilters: urlState.hasActiveFilters,
    resetFilters: urlState.resetFilters,
    isLoading: isPending,
    isRefreshing: isFetching && !isPending,
    refetchPlans: refetch,
    errorMessage: error ? 'PLANS_CATALOG_LOAD_ERROR' : null,
    savePlan,
  };
}
