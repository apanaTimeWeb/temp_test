// RESPONSIBILITY: Own session-scoped promotions query, URL-synced filters, mutations, confirmed toggle, and KPI derivation.
// DATA FLOW: API -> TanStack Query -> useSuperadminPlansPromotions -> SuperadminPlansPromotionsPageClient.
'use client';

import { useMemo } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import {
  createPromotion, fetchPromotions, updatePromotion,
  type SuperadminPlansPromotionsCreatePayload, type SuperadminPlansPromotionsItemDto,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import {
  SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS, type PlansPromotionsQueryScope,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.query_keys';
import { useSuperadminPlansPromotionsConfirm } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsConfirm';
import { useSuperadminPlansPromotionsForm } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsForm';
import { useSuperadminPlansPromotionsUrlState } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsUrlState';
import type { PromotionsPaginationMeta } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import type { SuperadminBillingPromoSample } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsTypes';
import { buildPromoTogglePayload, mapPromoDtoToView } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsMappers';
import { PlansPromotionsRequestError, resolvePlansPromotionsError } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsError';

function readSessionScope(): PlansPromotionsQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminPlansPromotions() {
  const confirm = useSuperadminPlansPromotionsConfirm();
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const urlState = useSuperadminPlansPromotionsUrlState();
  const scope = useMemo(() => readSessionScope(), []);

  const { data: promosEnvelope, isPending, isFetching, error, refetch } = useQuery({
    queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.scopedList(scope, urlState.queryFilters),
    queryFn: async () => {
      const res = await fetchPromotions(urlState.queryFilters);
      if (!res.success) throw new Error('PROMO_LOAD_ERROR');
      return res;
    },
    placeholderData: keepPreviousData,
  });

  const rawPromos = useMemo<SuperadminPlansPromotionsItemDto[]>(
    () => (Array.isArray(promosEnvelope?.data) ? promosEnvelope.data : []),
    [promosEnvelope],
  );
  const rawPromoById = useMemo(() => new Map(rawPromos.map((dto) => [dto.id, dto])), [rawPromos]);
  const promos = useMemo<SuperadminBillingPromoSample[]>(
    () => rawPromos.map((dto) => mapPromoDtoToView(dto, locale, tCopy('COPY.PROMO_NO_EXPIRY'))),
    [rawPromos, locale, tCopy],
  );
  const meta: PromotionsPaginationMeta = useMemo(() => promosEnvelope?.meta ?? {
    total: rawPromos.length, page: urlState.page, limit: urlState.limit,
    totalPages: Math.max(1, Math.ceil(rawPromos.length / urlState.limit)),
    hasNextPage: false, hasPrevPage: urlState.page > 1,
  }, [promosEnvelope?.meta, rawPromos.length, urlState.page, urlState.limit]);

  const invalidateScope = () => void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.scopedAll(scope) });
  const createPromoMutation = useMutation({
    mutationFn: async ({ payload, key }: { payload: SuperadminPlansPromotionsCreatePayload; key: string }) => {
      const res = await createPromotion(payload, key);
      if (!res.success) throw new PlansPromotionsRequestError('PROMO_SAVE_ERROR', res.statusCode, res.errorCode);
      return res;
    },
    onSuccess: invalidateScope,
  });
  const updatePromoMutation = useMutation({
    mutationFn: async ({ id, payload, key, ifMatchRevision }: { id: string; payload: SuperadminPlansPromotionsCreatePayload; key: string; ifMatchRevision: number }) => {
      const res = await updatePromotion(id, payload, key, ifMatchRevision);
      if (!res.success) throw new PlansPromotionsRequestError('PROMO_TOGGLE_ERROR', res.statusCode, res.errorCode);
      return res;
    },
    onSuccess: invalidateScope,
  });

  const formState = useSuperadminPlansPromotionsForm({
    tCopy, onCreate: createPromoMutation.mutateAsync, onUpdate: updatePromoMutation.mutateAsync,
  });

  const handleTogglePromoActive = async (dto: SuperadminPlansPromotionsItemDto) => {
    const nextActive = !dto.active;
    const approved = await confirm(
      nextActive ? tCopy('COPY.PROMO_CONFIRM_ACTIVATE', { code: dto.code }) : tCopy('COPY.PROMO_CONFIRM_DEACTIVATE', { code: dto.code }),
      {
        title: tCopy('COPY.CONFIRM_DIALOG_TITLE'),
        confirmLabel: nextActive ? tCopy('COPY.PROMO_BTN_ACTIVATE') : tCopy('COPY.PROMO_BTN_DEACTIVATE'),
        cancelLabel: tCopy('COPY.CANCEL'),
        destructive: !nextActive,
      },
    );
    if (!approved) return;
    try {
      await updatePromoMutation.mutateAsync({
        id: dto.id, payload: buildPromoTogglePayload(dto, nextActive), key: createIdempotencyKey(), ifMatchRevision: dto.revision ?? 0,
      });
      toast.success(nextActive ? tCopy('COPY.PROMO_TOAST_ACTIVATED', { code: dto.code }) : tCopy('COPY.PROMO_TOAST_DEACTIVATED', { code: dto.code }), { id: `superadmin-promo-toggle:${dto.id}` });
    } catch (err) {
      const resolved = resolvePlansPromotionsError(err);
      const baseMsg = tCopy(resolved.key);
      toast.error(resolved.errorCode ? `${baseMsg} (${resolved.errorCode})` : baseMsg, { id: `superadmin-promo-toggle-error:${dto.id}` });
    }
  };

  const activeCount = useMemo(() => promos.filter((p) => p.status === 'Active').length, [promos]);
  const totalUses = useMemo(() => promos.reduce((sum, p) => sum + p.uses, 0), [promos]);
  const totalMaxUses = useMemo(() => promos.reduce((sum, p) => sum + p.maxUses, 0), [promos]);
  const expiredCount = useMemo(() => promos.filter((p) => p.status !== 'Active').length, [promos]);

  return {
    tCopy, locale, promos, rawPromoById, meta,
    page: urlState.page, setPage: urlState.setPage,
    searchQuery: urlState.searchQuery, setSearchQuery: urlState.setSearchQuery,
    statusFilter: urlState.statusFilter, setStatusFilter: urlState.setStatusFilter,
    hasActiveFilters: urlState.hasActiveFilters, resetFilters: urlState.resetFilters,
    isLoading: isPending, isRefreshing: isFetching && !isPending,
    refetchPromos: refetch, errorMessage: error ? 'PROMO_LOAD_ERROR' : null,
    createPromoMutation, updatePromoMutation, handleTogglePromoActive,
    activeCount, totalUses, totalMaxUses, expiredCount,
    ...formState,
  };
}
