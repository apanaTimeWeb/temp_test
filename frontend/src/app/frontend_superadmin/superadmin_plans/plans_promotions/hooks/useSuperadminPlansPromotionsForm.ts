// RESPONSIBILITY: Own RHF v7 form, unsaved-changes guard, past-date expiry check, modal open/edit lifecycle, and single-intent idempotency key.
// FLOW: useSuperadminPlansPromotions -> useSuperadminPlansPromotionsForm -> CreateModal.
'use client';

import { useCallback, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import type {
  SuperadminPlansPromotionsCreatePayload,
  SuperadminPlansPromotionsItemDto,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import { useSuperadminPlansPromotionsConfirm } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsConfirm';
import { useSuperadminPlansPromotionsUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsUnsavedChangesGuard';
import {
  SuperadminBillingPromoSchema,
  type SuperadminBillingPromoFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import {
  buildPromoCreatePayload,
  mapPromoDtoToFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsMappers';
import { resolvePlansPromotionsError } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsError';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsFormatters';

export interface SavedPromoSummaryView {
  readonly code: string;
  readonly discount: string;
  readonly expiry: string;
  readonly maxUses: number;
}

const EMPTY_PROMO_VALUES: SuperadminBillingPromoFormValues = {
  code: '',
  discountKind: 'PERCENT',
  discountValue: '',
  description: '',
  expiry: '',
  maxUses: 100,
  applicablePlanIds: [],
};

type TranslateFn = (key: string, values?: Record<string, string | number>) => string;

interface UsePromotionsFormArgs {
  tCopy: TranslateFn;
  locale: string;
  onCreate: (args: { payload: SuperadminPlansPromotionsCreatePayload; key: string }) => Promise<unknown>;
  onUpdate: (args: { id: string; payload: SuperadminPlansPromotionsCreatePayload; key: string; ifMatchRevision: number }) => Promise<unknown>;
}

function getTodayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function useSuperadminPlansPromotionsForm({ tCopy, locale, onCreate, onUpdate }: UsePromotionsFormArgs) {
  const confirm = useSuperadminPlansPromotionsConfirm();
  const saveKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const [promoPreview, setPromoPreview] = useState<SavedPromoSummaryView | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingPromo, setEditingPromo] = useState<SuperadminPlansPromotionsItemDto | null>(null);

  const {
    register, handleSubmit, reset, watch, setValue, setError, setFocus, formState: { errors, isDirty },
  } = useForm<SuperadminBillingPromoFormValues>({
    resolver: zodResolver(SuperadminBillingPromoSchema),
    defaultValues: EMPTY_PROMO_VALUES,
    mode: 'onBlur',
  });
  useSuperadminPlansPromotionsUnsavedChangesGuard(isDirty, tCopy('COPY.UNSAVED_CHANGES_WARNING'));

  const showFeedback = (msg: string, isErr = false) => {
    const id = 'superadmin:superadmin_billing:SuperadminPlansPromotionsPageClient:feedback';
    if (isErr) toast.error(msg, { id });
    else toast.success(msg, { id });
  };

  const openCreateModal = useCallback(() => {
    setEditingPromo(null);
    saveKeyRef.current = null;
    reset(EMPTY_PROMO_VALUES);
    setShowModal(true);
  }, [reset]);

  const openEditModal = useCallback((dto: SuperadminPlansPromotionsItemDto) => {
    setEditingPromo(dto);
    saveKeyRef.current = null;
    reset(mapPromoDtoToFormValues(dto));
    setShowModal(true);
  }, [reset]);

  const requestClosePromo = useCallback(async () => {
    if (isDirty && !(await confirm(tCopy('COPY.UNSAVED_CHANGES_WARNING')))) return;
    reset(EMPTY_PROMO_VALUES);
    setEditingPromo(null);
    setShowModal(false);
  }, [confirm, isDirty, reset, tCopy]);

  const handleSavePromo = async (values: SuperadminBillingPromoFormValues) => {
    const trimmedExpiry = values.expiry.trim();
    const originalExpiry = editingPromo?.expiresAt ? String(editingPromo.expiresAt).slice(0, 10) : '';
    if (trimmedExpiry && trimmedExpiry < getTodayUtcDate() && trimmedExpiry !== originalExpiry) {
      setError('expiry', { type: 'validate', message: 'SUPERADMIN_BILLING.VALIDATION.EXPIRY_MUST_NOT_BE_PAST' });
      setFocus('expiry');
      return;
    }

    const payload = buildPromoCreatePayload(values, editingPromo);
    const sig = JSON.stringify({ op: editingPromo ? 'UPDATE' : 'CREATE', id: editingPromo?.id ?? null, rev: editingPromo?.revision ?? 0, payload });
    if (saveKeyRef.current?.sig !== sig) saveKeyRef.current = { sig, key: createIdempotencyKey() };
    const key = saveKeyRef.current.key;
    try {
      if (editingPromo) {
        await onUpdate({ id: editingPromo.id, payload, key, ifMatchRevision: editingPromo.revision ?? 0 });
      } else {
        await onCreate({ payload, key });
      }
      saveKeyRef.current = null;
      const discountText =
        payload.discountKind === 'PERCENT'
          ? `${Number(Number(payload.discountPercent ?? 0).toFixed(2))}%`
          : FormatCurrency(Number(payload.discountAmountMinor ?? 0), payload.currency ?? 'INR', locale);
      setPromoPreview({
        code: payload.code,
        discount: discountText,
        expiry: trimmedExpiry || tCopy('COPY.PROMO_NO_EXPIRY'),
        maxUses: payload.maxUses,
      });
      setEditingPromo(null);
      setShowModal(false);
      reset(EMPTY_PROMO_VALUES);
      showFeedback(
        editingPromo
          ? tCopy('COPY.PROMO_TOAST_UPDATED', { code: payload.code })
          : tCopy('COPY.PROMO_TOAST_CREATED', { code: payload.code }),
      );
    } catch (err) {
      const resolved = resolvePlansPromotionsError(err);
      const baseMsg = tCopy(resolved.key);
      showFeedback(resolved.errorCode ? `${baseMsg} (${resolved.errorCode})` : baseMsg, true);
    }
  };

  return {
    promoPreview, setPromoPreview, showModal, setShowModal, editingPromo,
    register, handleSubmit, reset, watch, setValue, setFocus, errors,
    openCreateModal, openEditModal, requestClosePromo, handleSavePromo,
  };
}
