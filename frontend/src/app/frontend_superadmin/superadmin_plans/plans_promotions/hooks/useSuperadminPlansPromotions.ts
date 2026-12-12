// RESPONSIBILITY: Own query, mutations, RHF v7 form, and derived KPI state for Superadmin Plans Promotions.
// DATA FLOW: API (fetchPromotions/createPromotion/updatePromotion) -> TanStack Query -> useSuperadminPlansPromotions -> SuperadminPlansPromotionsPageClient.
'use client';

import { useState, useCallback, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { createIdempotencyKey } from '@/lib/api';
import { SuperadminBillingPromoSchema, type SuperadminBillingPromoFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsFormatters';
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

function mapPromoDtoToView(dto: SuperadminPlansPromotionsItemDto, locale: string): SuperadminBillingPromoSample {
  const isPercent = dto.discountKind === 'PERCENT' || dto.discountKind === 'PERCENTAGE';
  const discountLabel = isPercent
    ? `${dto.discountPercent ?? 0}%`
    : FormatCurrency(Number(dto.discountAmountMinor ?? 0), dto.currency ?? 'INR', locale);
  return {
    id: dto.id,
    code: dto.code,
    discount: discountLabel,
    uses: dto.usesCount ?? 0,
    maxUses: dto.maxUses ?? 0,
    expiry: dto.expiresAt ? new Date(dto.expiresAt).toLocaleDateString('en-IN') : 'No Expiry',
    status: dto.active ? 'Active' : 'Expired',
  };
}

/**
 * @description Manages promotions query, create/toggle mutations, and form lifecycle.
 */
export function useSuperadminPlansPromotions() {
  const confirm = useSuperadminPlansPromotionsConfirm();
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const queryClient = useQueryClient();

  const { data: promosEnvelope } = useQuery({
    queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.list({}),
    queryFn: () => fetchPromotions(),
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

  const [promoPreview, setPromoPreview] = useState<SuperadminBillingPromoFormValues | null>(null);
  const [showModal, setShowModal] = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<SuperadminBillingPromoFormValues>({
    resolver: zodResolver(SuperadminBillingPromoSchema),
    defaultValues: { code: '', discount: '', expiry: '', maxUses: 100 },
    mode: 'onBlur',
  });
  useSuperadminPlansPromotionsUnsavedChangesGuard(isDirty, tCopy('COPY.UNSAVED_CHANGES_WARNING'));

  const showToast = (msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_billing:SuperadminPlansPromotionsPageClient:feedback' });
  };

  const createPromoMutation = useMutation({
    mutationFn: ({ payload, key }: { payload: SuperadminPlansPromotionsCreatePayload; key: string }) =>
      createPromotion(payload, key),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.all });
    },
  });

  const updatePromoMutation = useMutation({
    mutationFn: ({ id, payload, key, ifMatchRevision }: { id: string; payload: SuperadminPlansPromotionsCreatePayload; key: string; ifMatchRevision: number }) =>
      updatePromotion(id, payload, key, ifMatchRevision),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.all });
    },
  });

  const handleTogglePromoActive = async (dto: SuperadminPlansPromotionsItemDto) => {
    const isPercent = dto.discountKind === 'PERCENT' || dto.discountKind === 'PERCENTAGE';
    const nextActive = !dto.active;
    const payload: SuperadminPlansPromotionsCreatePayload = {
      code: dto.code,
      description: dto.description ?? null,
      active: nextActive,
      discountKind: isPercent ? 'PERCENT' : 'FIXED',
      discountAmountMinor: isPercent ? null : String(dto.discountAmountMinor ?? '0'),
      currency: isPercent ? null : (dto.currency ?? 'INR'),
      discountPercent: isPercent ? Number(dto.discountPercent ?? 0).toFixed(4) : null,
      expiresAt: dto.expiresAt ?? null,
      maxUses: dto.maxUses ?? 1,
    };
    try {
      const res = await updatePromoMutation.mutateAsync({ id: dto.id, payload, key: createIdempotencyKey(), ifMatchRevision: dto.revision ?? 0 });
      if (!res.success) {
        throw new Error(res.message || 'Failed to update coupon status.');
      }
      toast.success(nextActive ? `Coupon "${dto.code}" activated.` : `Coupon "${dto.code}" deactivated.`, { id: `superadmin-promo-toggle:${dto.id}` });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update coupon status.', { id: `superadmin-promo-toggle-error:${dto.id}` });
    }
  };

  const requestClosePromo = useCallback(async () => {
    if (isDirty && !(await confirm(tCopy('COPY.UNSAVED_CHANGES_WARNING')))) return;
    reset({ code: '', discount: '', expiry: '', maxUses: 100 });
    setShowModal(false);
  }, [confirm, isDirty, reset, tCopy]);

  const handleSavePromo = async (values: SuperadminBillingPromoFormValues) => {
    const rawDiscount = values.discount.trim();
    const numericDiscount = Number(rawDiscount.replace(/[^0-9.]/g, '')) || 0;
    const isPercent = rawDiscount.includes('%') || numericDiscount <= 100;
    const payload: SuperadminPlansPromotionsCreatePayload = {
      code: values.code.trim().toUpperCase(),
      description: 'Created from Superadmin Promotions console',
      active: true,
      discountKind: isPercent ? 'PERCENT' : 'FIXED',
      discountAmountMinor: isPercent ? null : String(Math.round(numericDiscount * 100)),
      currency: isPercent ? null : 'INR',
      discountPercent: isPercent ? numericDiscount.toFixed(4) : null,
      expiresAt: values.expiry ? new Date(values.expiry).toISOString() : null,
      maxUses: Number(values.maxUses) || 100,
    };
    try {
      await createPromoMutation.mutateAsync({ payload, key: createIdempotencyKey() });
      setPromoPreview(values);
      setShowModal(false);
      reset({ code: '', discount: '', expiry: '', maxUses: 100 });
      showToast(`Promotion "${payload.code}" saved`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create promotion');
    }
  };

  const activeCount = useMemo(() => promos.filter((p) => p.status === 'Active').length, [promos]);
  const totalUses = useMemo(() => promos.reduce((sum, p) => sum + p.uses, 0), [promos]);
  const totalMaxUses = useMemo(() => promos.reduce((sum, p) => sum + p.maxUses, 0), [promos]);
  const expiredCount = useMemo(() => promos.filter((p) => p.status !== 'Active').length, [promos]);

  return {
    tCopy, locale, promos, rawPromoById, promoPreview, setPromoPreview, showModal, setShowModal,
    register, handleSubmit, reset, errors, createPromoMutation, updatePromoMutation,
    handleTogglePromoActive, requestClosePromo, handleSavePromo,
    activeCount, totalUses, totalMaxUses, expiredCount,
  };
}
