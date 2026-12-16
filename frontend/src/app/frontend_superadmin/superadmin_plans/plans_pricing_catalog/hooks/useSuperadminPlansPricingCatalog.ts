'use client';

// DATA FLOW: TanStack Query (fetchPricingPlans, createPricingPlan, updatePricingPlan) -> useSuperadminPlansPricingCatalog -> PageClient.
import { useCallback, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import {
  createPricingPlan,
  fetchPricingPlans,
  updatePricingPlan,
  type SuperadminPlansPricingCatalogCreatePayload,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api';
import { SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.query_keys';
import type { PricingCatalogPaginationMeta } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/schemas/SuperadminPlansPricingCatalogPlanSchema';
import type {
  SuperadminSubscriptionPlan,
  SuperadminSubscriptionPlanFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';
import {
  buildPlanCreatePayload,
  mapDtoToPlan,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogMappers';

const DEFAULT_PAGE_LIMIT = 12;

export function useSuperadminPlansPricingCatalog() {
  const queryClient = useQueryClient();
  const idempotencyKeyRef = useRef<string | null>(null);
  const [page, setPage] = useState(1);

  const { data: catalogEnvelope, isPending, isFetching, error, refetch } = useQuery({
    queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.list({ page, limit: DEFAULT_PAGE_LIMIT }),
    queryFn: async () => {
      const res = await fetchPricingPlans({ page, limit: DEFAULT_PAGE_LIMIT });
      if (!res.success) {
        throw new Error(res.message || 'Failed to load pricing catalog');
      }
      return res;
    },
  });

  const plans = useMemo(() => {
    const rawList = Array.isArray(catalogEnvelope?.data) ? catalogEnvelope.data : [];
    return rawList.map(mapDtoToPlan);
  }, [catalogEnvelope]);

  const meta: PricingCatalogPaginationMeta = useMemo(
    () =>
      catalogEnvelope?.meta ?? {
        total: plans.length,
        page,
        limit: DEFAULT_PAGE_LIMIT,
        totalPages: Math.max(1, Math.ceil(plans.length / DEFAULT_PAGE_LIMIT)),
        hasNextPage: false,
        hasPrevPage: page > 1,
      },
    [catalogEnvelope?.meta, plans.length, page],
  );

  const createMutation = useMutation({
    mutationFn: async ({ payload, key }: { payload: SuperadminPlansPricingCatalogCreatePayload; key: string }) => {
      const res = await createPricingPlan(payload, key);
      if (!res.success) throw new Error(res.message || 'Failed to create pricing plan');
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.all });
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
      if (!res.success) throw new Error(res.message || 'Failed to update pricing plan');
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.all });
    },
  });

  const savePlan = useCallback(
    async (
      formValues: SuperadminSubscriptionPlanFormValues,
      editPlan: (SuperadminSubscriptionPlan & { revision?: number }) | null,
    ) => {
      const payload = buildPlanCreatePayload(formValues, editPlan ? editPlan.isPopular : false);
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = createIdempotencyKey();
      }
      const key = idempotencyKeyRef.current;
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
    page,
    setPage,
    isLoading: isPending,
    isRefreshing: isFetching && !isPending,
    refetchPlans: refetch,
    errorMessage: error instanceof Error ? error.message : null,
    savePlan,
  };
}
