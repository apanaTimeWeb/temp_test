// DATA FLOW: API -> useSuperadminPlansPromotionsQueries -> SuperadminPlansPromotionsScreen
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createPromotion,
  fetchPromotionById,
  fetchPromotions,
  updatePromotion,
  type SuperadminPlansPromotionsCreatePayload,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import { SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.query_keys';

export function useSuperadminPlansPromotionsList(
  filters: Readonly<Record<string, string | number | boolean | null | undefined>> = {},
) {
  return useQuery({
    queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.list(filters),
    queryFn: () =>
      fetchPromotions(
        Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== null && v !== undefined)) as Record<
          string,
          string | number | boolean
        >,
      ),
  });
}

export function useSuperadminPlansPromotionsDetail(id: string) {
  return useQuery({
    queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.detail(id),
    queryFn: () => fetchPromotionById(id),
    enabled: Boolean(id),
  });
}

export function useSuperadminPlansPromotionsCreate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: SuperadminPlansPromotionsCreatePayload; idempotencyKey: string }) =>
      createPromotion(payload, idempotencyKey),
    onSuccess: (res) => {
      if (res.success) {
        void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.lists() });
      }
    },
  });
}

export function useSuperadminPlansPromotionsUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
      idempotencyKey,
      ifMatchRevision,
    }: {
      id: string;
      payload: Partial<SuperadminPlansPromotionsCreatePayload>;
      idempotencyKey: string;
      ifMatchRevision: number;
    }) => updatePromotion(id, payload, idempotencyKey, ifMatchRevision),
    onSuccess: (res, vars) => {
      if (res.success) {
        void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.lists() });
        void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.detail(vars.id) });
      }
    },
  });
}
