// RESPONSIBILITY: Own React Hook Form v7 + Zod validation, live plan catalog binding, dirty guard, and destructive confirm for Action Modal.
// DATA FLOW: ActionModal -> useSuperadminSubscriptionsOverviewActionModal -> useConfirm / onSave -> API mutation.
'use client';

import { useEffect } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import {
  SUPERADMIN_SUBSCRIPTION_ACTION_SCHEMA,
  type SuperadminSubscriptionActionValues,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/superadmin_subscriptions_overview.schema';
import type {
  SuperadminSubscriptionPaymentStatus,
  SuperadminSubscriptionRecord,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import type { SubscriptionPlanCatalogItem } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewQueries';
import { useSuperadminSubscriptionsOverviewConfirm } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewConfirm';
import { useSuperadminSubscriptionsOverviewUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewUnsavedChangesGuard';

interface UseSubscriptionActionModalParams {
  subscription: SuperadminSubscriptionRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: SuperadminSubscriptionRecord, reason?: string) => void;
  planCatalog: SubscriptionPlanCatalogItem[];
}

const DESTRUCTIVE_STATUSES = new Set<SuperadminSubscriptionPaymentStatus>(['Suspended', 'Cancelled', 'Expired']);
const VALID_ACTION_STATUSES = new Set(['Active', 'Trial', 'Past Due', 'Grace Period', 'Suspended', 'Cancelled', 'Expired']);

const EMPTY_ACTION_DEFAULTS: SuperadminSubscriptionActionValues = {
  subscriptionId: '',
  plan: '',
  cycle: 'Monthly',
  mrr: 0,
  status: 'Active',
  gracePeriodDays: 7,
  autoRenewal: true,
  renewalDate: '',
  discountPercent: 0,
  reason: '',
};

function toActionStatus(raw?: string): SuperadminSubscriptionActionValues['status'] {
  if (raw && VALID_ACTION_STATUSES.has(raw)) return raw as SuperadminSubscriptionActionValues['status'];
  if (raw === 'Paid') return 'Active';
  if (raw === 'Due Soon') return 'Grace Period';
  if (raw === 'Overdue') return 'Past Due';
  return 'Active';
}

export function useSuperadminSubscriptionsOverviewActionModal({
  subscription,
  isOpen,
  onClose,
  onSave,
  planCatalog,
}: UseSubscriptionActionModalParams) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const confirm = useSuperadminSubscriptionsOverviewConfirm();

  const form = useForm<SuperadminSubscriptionActionValues>({
    resolver: zodResolver(SUPERADMIN_SUBSCRIPTION_ACTION_SCHEMA),
    defaultValues: EMPTY_ACTION_DEFAULTS,
    mode: 'onBlur',
  });

  const { reset, formState, setFocus } = form;

  // Effect contract: hydrate RHF values cleanly whenever the modal opens for a subscription record.
  useEffect(() => {
    if (!isOpen || !subscription) {
      reset(EMPTY_ACTION_DEFAULTS);
      return;
    }
    reset({
      subscriptionId: subscription.id,
      plan: subscription.plan ?? '',
      cycle: subscription.cycle === 'Yearly' ? 'Yearly' : subscription.cycle === 'Half-Yearly' ? 'Half-Yearly' : 'Monthly',
      mrr: Number(subscription.customPrice ?? subscription.mrr ?? 0),
      status: toActionStatus(subscription.status),
      gracePeriodDays: subscription.gracePeriodDays ?? 7,
      autoRenewal: subscription.autoRenewal ?? true,
      renewalDate: subscription.renewalDate ?? '',
      discountPercent: subscription.discountPercent ?? 0,
      reason: '',
    });
  }, [isOpen, subscription, reset]);

  const { confirmLeave } = useSuperadminSubscriptionsOverviewUnsavedChangesGuard(
    isOpen && formState.isDirty,
    t('COPY.UNSAVED_CHANGES_SUBSCRIPTION'),
  );

  const handleRequestClose = async () => {
    const approved = await confirmLeave();
    if (approved) onClose();
  };

  const onInvalid = (errors: FieldErrors<SuperadminSubscriptionActionValues>) => {
    const order: Array<keyof SuperadminSubscriptionActionValues> = [
      'plan', 'status', 'renewalDate', 'cycle', 'mrr', 'gracePeriodDays', 'discountPercent', 'reason',
    ];
    const firstKey = order.find((key) => Boolean(errors[key]));
    if (firstKey) setFocus(firstKey);
  };

  const onValid = async (values: SuperadminSubscriptionActionValues) => {
    if (!subscription) return;
    if (DESTRUCTIVE_STATUSES.has(values.status) && values.status !== subscription.status) {
      const approved = await confirm(
        t('COPY.CONFIRM_DESTRUCTIVE_STATUS', { tenant: subscription.tenant, status: values.status }),
        {
          title: t('COPY.CONFIRM_DESTRUCTIVE_TITLE'),
          confirmLabel: t('COPY.CONFIRM_DIALOG_CONTINUE'),
          cancelLabel: t('COPY.CONFIRM_DIALOG_CANCEL'),
          destructive: true,
        },
      );
      if (!approved) return;
    }
    onSave(
      {
        ...subscription,
        plan: values.plan,
        status: values.status,
        cycle: values.cycle,
        mrr: values.mrr,
        customPrice: values.mrr,
        autoRenewal: values.autoRenewal,
        renewalDate: values.renewalDate || undefined,
        gracePeriodDays: values.gracePeriodDays,
        discountPercent: values.discountPercent,
      },
      values.reason?.trim() || undefined,
    );
  };

  return {
    form,
    planCatalog,
    isDirty: formState.isDirty,
    handleRequestClose,
    submitForm: form.handleSubmit(onValid, onInvalid),
  };
}
