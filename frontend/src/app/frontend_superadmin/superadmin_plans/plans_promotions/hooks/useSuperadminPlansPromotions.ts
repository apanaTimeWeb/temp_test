// RESPONSIBILITY: Own query, mutations, pagination, RHF v7 form, and derived KPI state for Superadmin Plans Promotions.
// DATA FLOW: API (fetchPromotions/createPromotion/updatePromotion) -> TanStack Query -> useSuperadminPlansPromotions -> SuperadminPlansPromotionsPageClient.
'use client';

import { useState, useCallback, useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { createIdempotencyKey } from '@/lib/api';
import {
  SuperadminBillingPromoSchema,
  type PromotionsPaginationMeta,
  type SuperadminBillingPromoFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import type { SuperadminBillingPromoSample } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsTypes';
import {
  fetchPromotions,
  createPromotion,
  updatePromotion,
  type SuperadminPlansPromotionsItemDto,
  type SuperadminPlansPromotionsCreatePayload,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import { SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.query_keys';
import { useSuperadminPlansPromotionsConfirm } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsConfirm';
import { useSuperadminPlansPromotionsUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsUnsavedChangesGuard';
import {
  buildPromoCreatePayload,
  buildPromoTogglePayload,
  mapPromoDtoToFormValues,
  mapPromoDtoToView,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsMappers';

const DEFAULT_PAGE_LIMIT = 12;

export function useSuperadminPlansPromotions() {
  const confirm = useSuperadminPlansPromotionsConfirm();
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const saveKeyRef = useRef<string | null>(null);
  const [page, setPage] = useState(1);

  const { data: promosEnvelope, isPending, isFetching, error, refetch } = useQuery({
    queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.list({ page, limit: DEFAULT_PAGE_LIMIT }),
    queryFn: async () => {
      const res = await fetchPromotions({ page, limit: DEFAULT_PAGE_LIMIT });
      if (!res.success) throw new Error(res.message || 'Failed to load promotions');
      return res;
    },
  });

  const rawPromos = useMemo<SuperadminPlansPromotionsItemDto[]>(
    () => (Array.isArray(promosEnvelope?.data) ? promosEnvelope.data : []),
    [promosEnvelope],
  );
  const rawPromoById = useMemo(() => new Map(rawPromos.map((dto) => [dto.id, dto])), [rawPromos]);
  const promos = useMemo<SuperadminBillingPromoSample[]>(
    () => rawPromos.map((dto) => mapPromoDtoToView(dto, locale)),
    [rawPromos, locale],
  );

  const meta: PromotionsPaginationMeta = useMemo(
    () =>
      promosEnvelope?.meta ?? {
        total: rawPromos.length,
        page,
        limit: DEFAULT_PAGE_LIMIT,
        totalPages: Math.max(1, Math.ceil(rawPromos.length / DEFAULT_PAGE_LIMIT)),
        hasNextPage: false,
        hasPrevPage: page > 1,
      },
    [promosEnvelope?.meta, rawPromos.length, page],
  );

  const [promoPreview, setPromoPreview] = useState<SuperadminBillingPromoFormValues | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingPromo, setEditingPromo] = useState<SuperadminPlansPromotionsItemDto | null>(null);

  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<SuperadminBillingPromoFormValues>({
    resolver: zodResolver(SuperadminBillingPromoSchema),
    defaultValues: { code: '', discount: '', expiry: '', maxUses: 100 },
    mode: 'onBlur',
  });
  useSuperadminPlansPromotionsUnsavedChangesGuard(isDirty, tCopy('COPY.UNSAVED_CHANGES_WARNING'));

  const showToast = (msg: string, isErr = false) => {
    if (isErr) toast.error(msg, { id: 'superadmin:superadmin_billing:SuperadminPlansPromotionsPageClient:feedback' });
    else toast.success(msg, { id: 'superadmin:superadmin_billing:SuperadminPlansPromotionsPageClient:feedback' });
  };

  const createPromoMutation = useMutation({
    mutationFn: async ({ payload, key }: { payload: SuperadminPlansPromotionsCreatePayload; key: string }) => {
      const res = await createPromotion(payload, key);
      if (!res.success) throw new Error(res.message || 'Failed to create promotion');
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.all });
    },
  });

  const updatePromoMutation = useMutation({
    mutationFn: async ({ id, payload, key, ifMatchRevision }: { id: string; payload: SuperadminPlansPromotionsCreatePayload; key: string; ifMatchRevision: number }) => {
      const res = await updatePromotion(id, payload, key, ifMatchRevision);
      if (!res.success) throw new Error(res.message || 'Failed to update coupon.');
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.all });
    },
  });

  const openCreateModal = useCallback(() => {
    setEditingPromo(null);
    saveKeyRef.current = null;
    reset({ code: '', discount: '', expiry: '', maxUses: 100 });
    setShowModal(true);
  }, [reset]);

  const openEditModal = useCallback((dto: SuperadminPlansPromotionsItemDto) => {
    setEditingPromo(dto);
    saveKeyRef.current = null;
    reset(mapPromoDtoToFormValues(dto));
    setShowModal(true);
  }, [reset]);

  const handleTogglePromoActive = async (dto: SuperadminPlansPromotionsItemDto) => {
    const nextActive = !dto.active;
    const payload = buildPromoTogglePayload(dto, nextActive);
    try {
      await updatePromoMutation.mutateAsync({ id: dto.id, payload, key: createIdempotencyKey(), ifMatchRevision: dto.revision ?? 0 });
      toast.success(nextActive ? `Coupon "${dto.code}" activated.` : `Coupon "${dto.code}" deactivated.`, { id: `superadmin-promo-toggle:${dto.id}` });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update coupon status.', { id: `superadmin-promo-toggle-error:${dto.id}` });
    }
  };

  const requestClosePromo = useCallback(async () => {
    if (isDirty && !(await confirm(tCopy('COPY.UNSAVED_CHANGES_WARNING')))) return;
    reset({ code: '', discount: '', expiry: '', maxUses: 100 });
    setEditingPromo(null);
    setShowModal(false);
  }, [confirm, isDirty, reset, tCopy]);

  const handleSavePromo = async (values: SuperadminBillingPromoFormValues) => {
    const payload = buildPromoCreatePayload(values, editingPromo);
    if (!saveKeyRef.current) saveKeyRef.current = createIdempotencyKey();
    try {
      if (editingPromo) {
        await updatePromoMutation.mutateAsync({
          id: editingPromo.id,
          payload,
          key: saveKeyRef.current,
          ifMatchRevision: editingPromo.revision ?? 0,
        });
      } else {
        await createPromoMutation.mutateAsync({ payload, key: saveKeyRef.current });
      }
      saveKeyRef.current = null;
      setPromoPreview(values);
      setEditingPromo(null);
      setShowModal(false);
      reset({ code: '', discount: '', expiry: '', maxUses: 100 });
      showToast(editingPromo ? `Promotion "${payload.code}" updated` : `Promotion "${payload.code}" created`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save promotion', true);
    }
  };

  const activeCount = useMemo(() => promos.filter((p) => p.status === 'Active').length, [promos]);
  const totalUses = useMemo(() => promos.reduce((sum, p) => sum + p.uses, 0), [promos]);
  const totalMaxUses = useMemo(() => promos.reduce((sum, p) => sum + p.maxUses, 0), [promos]);
  const expiredCount = useMemo(() => promos.filter((p) => p.status !== 'Active').length, [promos]);

  return {
    tCopy, locale, promos, rawPromoById, meta, page, setPage,
    promoPreview, setPromoPreview, showModal, setShowModal, editingPromo,
    isLoading: isPending,
    isRefreshing: isFetching && !isPending,
    refetchPromos: refetch,
    errorMessage: error instanceof Error ? error.message : null,
    register, handleSubmit, reset, errors, createPromoMutation, updatePromoMutation,
    openCreateModal, openEditModal, handleTogglePromoActive, requestClosePromo, handleSavePromo,
    activeCount, totalUses, totalMaxUses, expiredCount,
  };
}
