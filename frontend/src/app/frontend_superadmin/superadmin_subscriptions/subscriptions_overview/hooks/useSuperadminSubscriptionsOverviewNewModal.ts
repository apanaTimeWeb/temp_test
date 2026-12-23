// RESPONSIBILITY: Own React Hook Form v7 + Zod validation and unsaved-changes guard for New Subscription modal (<= 150 lines).
// DATA FLOW: NewModal -> useSuperadminSubscriptionsOverviewNewModal -> Promo hook / onCreate callback.
'use client';

import { useEffect } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import {
  SUPERADMIN_NEW_SUBSCRIPTION_SCHEMA,
  type SuperadminNewSubscriptionValues,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/superadmin_subscriptions_overview.schema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { useSuperadminSubscriptionsOverviewUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewUnsavedChangesGuard';
import { useSuperadminSubscriptionsOverviewPromo } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewPromo';
import type { SubscriptionPlanCatalogItem } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewQueries';

const EMPTY_DEFAULTS: SuperadminNewSubscriptionValues = {
  libraryId: undefined,
  planId: undefined,
  tenant: '',
  email: '',
  plan: '',
  cycle: 'Monthly',
  customPrice: 0,
  branchesCount: 1,
  isTrial: false,
  couponCode: '',
};

interface UseNewModalParams {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (record: SuperadminSubscriptionRecord) => void;
  planCatalog: SubscriptionPlanCatalogItem[];
}

export function useSuperadminSubscriptionsOverviewNewModal({
  isOpen,
  onClose,
  onCreate,
  planCatalog,
}: UseNewModalParams) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const form = useForm<SuperadminNewSubscriptionValues>({
    resolver: zodResolver(SUPERADMIN_NEW_SUBSCRIPTION_SCHEMA),
    defaultValues: EMPTY_DEFAULTS,
    mode: 'onBlur',
  });

  const { formState, reset, watch, setValue, getValues, setFocus } = form;
  const basePrice = Math.max(0, Number(watch('customPrice')) || 0);
  const selectedPlanId = watch('planId');
  const isTrial = watch('isTrial');
  const couponCode = watch('couponCode') ?? '';

  const promo = useSuperadminSubscriptionsOverviewPromo(basePrice, selectedPlanId);
  const { resetPromo } = promo;

  const { confirmLeave } = useSuperadminSubscriptionsOverviewUnsavedChangesGuard(
    isOpen && formState.isDirty,
    t('COPY.UNSAVED_CHANGES_SUBSCRIPTION'),
  );

  // Effect contract: cleanly reset promo quote whenever the target plan changes so plan-scoped rules re-evaluate.
  useEffect(() => {
    resetPromo();
  }, [selectedPlanId, resetPromo]);

  // Effect contract: cleanly reset form and promo state whenever the modal closes.
  useEffect(() => {
    if (isOpen) return;
    reset(EMPTY_DEFAULTS);
    resetPromo();
  }, [isOpen, reset, resetPromo]);

  // Effect contract: hydrate default plan selection once live catalog loads while modal is open and plan is blank.
  useEffect(() => {
    if (!isOpen || planCatalog.length === 0) return;
    const firstPlan = planCatalog[0];
    if (!firstPlan || getValues('plan')) return;
    setValue('plan', firstPlan.name, { shouldDirty: false });
    if (firstPlan.id) setValue('planId', firstPlan.id, { shouldDirty: false });
    setValue('customPrice', firstPlan.price, { shouldDirty: false });
    setValue('branchesCount', firstPlan.branches, { shouldDirty: false });
  }, [isOpen, planCatalog, getValues, setValue]);

  const previewFinalMrr = isTrial ? 0 : Math.max(0, Math.round(basePrice - promo.computedPromoDiscount));

  const handleApplyPromo = () =>
    promo.applyPromo(couponCode, (code) => setValue('couponCode', code, { shouldDirty: true }));

  const handleClearPromo = () => {
    promo.resetPromo();
    setValue('couponCode', '', { shouldDirty: true });
  };

  const handleRequestClose = async () => {
    const approved = await confirmLeave();
    if (approved) onClose();
  };

  const onInvalid = (errors: FieldErrors<SuperadminNewSubscriptionValues>) => {
    const order: Array<keyof SuperadminNewSubscriptionValues> = [
      'tenant', 'email', 'plan', 'branchesCount', 'cycle', 'customPrice', 'couponCode',
    ];
    const firstKey = order.find((key) => Boolean(errors[key]));
    if (firstKey) setFocus(firstKey);
  };

  const onValid = (values: SuperadminNewSubscriptionValues) => {
    const normalizedCoupon = promo.appliedPromo?.code || (values.couponCode?.trim() ? values.couponCode.trim().toUpperCase() : undefined);
    onCreate({
      id: '',
      ...(values.libraryId ? { libraryId: values.libraryId } : {}),
      ...(values.planId ? { planId: values.planId } : {}),
      tenant: values.tenant.trim(),
      plan: values.plan,
      cycle: values.cycle,
      customPrice: basePrice,
      mrr: previewFinalMrr,
      status: values.isTrial ? 'Trial' : 'Active',
      gracePeriodDays: 7,
      autoRenewal: !values.isTrial,
      discountPercent: promo.effectivePercent,
      couponCode: normalizedCoupon,
      branchesCount: values.branchesCount,
      email: values.email.trim(),
    });
  };

  return {
    form,
    appliedPromo: promo.appliedPromo,
    promoStatus: promo.promoStatus,
    promoMessage: promo.promoMessage,
    resetPromo: promo.resetPromo,
    handleApplyPromo,
    handleClearPromo,
    handleRequestClose,
    submitForm: form.handleSubmit(onValid, onInvalid),
  };
}
