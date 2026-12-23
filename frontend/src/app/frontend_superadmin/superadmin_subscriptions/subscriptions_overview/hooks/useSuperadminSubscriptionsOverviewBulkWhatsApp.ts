// RESPONSIBILITY: Manage Bulk WhatsApp template selection, live overdue filtering, RHF+Zod validation, wa.me launching, and metadata batch logging (<= 150L).
'use client';

import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useSuperadminSubscriptionsOverviewConfirm } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewConfirm';
import type {
  BulkWhatsappDispatchRequestDto,
  BulkWhatsappDispatchResponseDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import {
  buildBulkWhatsAppUrl,
  isOverdueEligibleForReminder,
  sanitizeBulkWhatsAppPhone,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewBulkWhatsAppUtils';

export type PresetTemplateId = 'renewal_notice' | 'payment_alert' | 'platform_update';
export interface BulkWhatsAppFormValues { message: string; includeOverdueOnly: boolean; }
export interface UseBulkWhatsAppArgs {
  isOpen: boolean;
  onClose: () => void;
  subscribers: readonly SuperadminSubscriptionRecord[];
  onDispatchBatch?: (payload: BulkWhatsappDispatchRequestDto) => Promise<BulkWhatsappDispatchResponseDto>;
}

export function useSuperadminSubscriptionsOverviewBulkWhatsApp({
  isOpen, onClose, subscribers, onDispatchBatch,
}: UseBulkWhatsAppArgs) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const locale = useLocale();
  const confirm = useSuperadminSubscriptionsOverviewConfirm();

  const presetTemplates = useMemo(() => [
    { id: 'renewal_notice' as PresetTemplateId, title: t('COPY.WA_TEMPLATE_RENEWAL_TITLE'), text: t('COPY.WA_TEMPLATE_RENEWAL_BODY') },
    { id: 'payment_alert' as PresetTemplateId, title: t('COPY.WA_TEMPLATE_PAYMENT_TITLE'), text: t('COPY.WA_TEMPLATE_PAYMENT_BODY') },
    { id: 'platform_update' as PresetTemplateId, title: t('COPY.WA_TEMPLATE_UPDATE_TITLE'), text: t('COPY.WA_TEMPLATE_UPDATE_BODY') },
  ], [t]);

  const formSchema = useMemo(() => z.object({
    message: z.string().trim().min(1, t('COPY.WA_MESSAGE_REQUIRED')).max(1000, t('COPY.WA_MESSAGE_TOO_LONG')),
    includeOverdueOnly: z.boolean(),
  }), [t]);

  const form = useForm<BulkWhatsAppFormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    defaultValues: { message: presetTemplates[0].text, includeOverdueOnly: false },
  });

  const includeOverdueOnly = form.watch('includeOverdueOnly');
  const [selectedTemplateId, setSelectedTemplateId] = useState<PresetTemplateId>('renewal_notice');
  const [lastBatch, setLastBatch] = useState<BulkWhatsappDispatchResponseDto | null>(null);
  const [openedIds, setOpenedIds] = useState<Set<string>>(new Set());

  const targetSubscribers = useMemo(
    () => (includeOverdueOnly ? subscribers.filter(isOverdueEligibleForReminder) : subscribers),
    [includeOverdueOnly, subscribers],
  );
  const contactableSubscribers = useMemo(
    () => targetSubscribers.filter((sub) => Boolean(sanitizeBulkWhatsAppPhone(sub.phone))),
    [targetSubscribers],
  );
  const openedInTargetCount = useMemo(
    () => contactableSubscribers.filter((sub) => openedIds.has(sub.id)).length,
    [contactableSubscribers, openedIds],
  );
  const progressPercent = contactableSubscribers.length === 0
    ? 0
    : Math.round((openedInTargetCount / contactableSubscribers.length) * 100);

  // Effect contract: clear batch feedback/progress on close and support Escape dismissal while open.
  useEffect(() => {
    if (!isOpen) {
      setOpenedIds(new Set());
      setLastBatch(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const selectTemplate = (tplId: PresetTemplateId, text: string) => {
    setSelectedTemplateId(tplId);
    form.setValue('message', text, { shouldDirty: true, shouldValidate: true });
  };

  const handleOpenChat = async (sub: SuperadminSubscriptionRecord) => {
    if (!(await form.trigger('message', { shouldFocus: true }))) return;
    const phone = sanitizeBulkWhatsAppPhone(sub.phone);
    if (!phone) {
      toast.error(t('COPY.WA_INVALID_PHONE', { tenant: sub.tenant || t('COPY.WA_DEFAULT_PARTNER') }), {
        id: 'superadmin:subscriptions_overview:whatsapp-invalid-phone',
      });
      return;
    }
    const url = buildBulkWhatsAppUrl(phone, form.getValues('message').trim(), sub, locale, {
      partner: t('COPY.WA_DEFAULT_PARTNER'), plan: t('COPY.WA_DEFAULT_PLAN'), status: t('COPY.STATUS_PAID'),
    });
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    setOpenedIds((prev) => new Set(prev).add(sub.id));
  };

  const handleOpenNextPending = () => {
    const nextPending = contactableSubscribers.find((s) => !openedIds.has(s.id));
    if (nextPending) void handleOpenChat(nextPending);
  };

  const handleDispatchBatch = form.handleSubmit(async (values) => {
    if (!onDispatchBatch || contactableSubscribers.length === 0) return;
    const approved = await confirm(t('COPY.WA_DISPATCH_CONFIRM_BODY', { count: contactableSubscribers.length }), {
      title: t('COPY.WA_DISPATCH_CONFIRM_TITLE'),
      confirmLabel: t('COPY.WA_DISPATCH_CONFIRM_BUTTON'),
      cancelLabel: t('COPY.CANCEL'),
      destructive: false,
    });
    if (!approved) return;
    try {
      setLastBatch(await onDispatchBatch({
        subscriberIds: contactableSubscribers.slice(0, 200).map((s) => s.id),
        templateKey: selectedTemplateId.toUpperCase(),
        message: values.message.trim(),
        includeOverdueOnly: values.includeOverdueOnly,
      }));
    } catch {
      // Mutation hook displays deduplicated localized error toast.
    }
  });

  return {
    locale, form, presetTemplates, selectedTemplateId, includeOverdueOnly,
    targetSubscribers, contactableCount: contactableSubscribers.length,
    missingPhoneCount: targetSubscribers.length - contactableSubscribers.length,
    openedInTargetCount, messageError: form.formState.errors.message?.message ?? null,
    lastBatch, openedIds, progressPercent,
    selectTemplate, handleOpenChat, handleOpenNextPending, handleDispatchBatch,
  };
}
