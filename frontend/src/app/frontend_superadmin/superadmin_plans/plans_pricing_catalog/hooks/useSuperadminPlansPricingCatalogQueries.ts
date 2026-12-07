// DATA FLOW: API -> useSuperadminPlansPricingCatalogQueries -> SuperadminPlansPricingCatalogScreen
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createPricingPlan,
  fetchPricingPlanById,
  fetchPricingPlans,
  updatePricingPlan,
  type SuperadminPlansPricingCatalogCreatePayload,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api';
import { SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.query_keys';

export function useSuperadminPlansPricingCatalogList(
  filters: Readonly<Record<string, string | number | boolean | null | undefined>> = {},
) {
  return useQuery({
    queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.list(filters),
    queryFn: () =>
      fetchPricingPlans(
        Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== null && v !== undefined)) as Record<
          string,
          string | number | boolean
        >,
      ),
  });
}

export function useSuperadminPlansPricingCatalogDetail(id: string) {
  return useQuery({
    queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.detail(id),
    queryFn: () => fetchPricingPlanById(id),
    enabled: Boolean(id),
  });
}

export function useSuperadminPlansPricingCatalogCreate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: SuperadminPlansPricingCatalogCreatePayload; idempotencyKey: string }) =>
      createPricingPlan(payload, idempotencyKey),
    onSuccess: (res) => {
      if (res.success) {
        void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.lists() });
      }
    },
  });
}

export function useSuperadminPlansPricingCatalogUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
      idempotencyKey,
      ifMatchRevision,
    }: {
      id: string;
      payload: Partial<SuperadminPlansPricingCatalogCreatePayload>;
      idempotencyKey: string;
      ifMatchRevision: number;
    }) => updatePricingPlan(id, payload, idempotencyKey, ifMatchRevision),
    onSuccess: (res, vars) => {
      if (res.success) {
        void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.lists() });
        void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.detail(vars.id) });
      }
    },
  });
}
