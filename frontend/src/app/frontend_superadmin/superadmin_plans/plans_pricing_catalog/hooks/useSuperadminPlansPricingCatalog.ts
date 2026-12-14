'use client';

// DATA FLOW: TanStack Query (fetchPricingPlans, createPricingPlan, updatePricingPlan) -> useSuperadminPlansPricingCatalog -> PageClient.
import { useCallback, useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import {
  createPricingPlan,
  fetchPricingPlans,
  updatePricingPlan,
  type SuperadminPlansPricingCatalogCreatePayload,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api';
import { SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.query_keys';
import type {
  SuperadminSubscriptionPlan,
  SuperadminSubscriptionPlanFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';
import {
  buildPlanCreatePayload,
  mapDtoToPlan,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogMappers';

export function useSuperadminPlansPricingCatalog() {
  const queryClient = useQueryClient();
  const idempotencyKeyRef = useRef<string | null>(null);

  const { data: catalogEnvelope, isPending, error } = useQuery({
    queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.list({}),
    queryFn: async () => {
      const res = await fetchPricingPlans();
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
    isLoading: isPending,
    errorMessage: error instanceof Error ? error.message : null,
    savePlan,
  };
}
