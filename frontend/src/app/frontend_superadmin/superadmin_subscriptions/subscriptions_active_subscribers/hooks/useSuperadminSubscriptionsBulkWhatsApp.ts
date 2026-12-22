// RESPONSIBILITY: Manage Bulk WhatsApp template selection, RHF+Zod validation, chat launching, and confirmed batch logging.
// FLOW: BulkWhatsAppModal -> useSuperadminSubscriptionsBulkWhatsApp -> RHF+Zod + Utils + useConfirm + onDispatchBatch.
'use client';

import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useSuperadminSubscriptionsActiveSubscribersConfirm } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/hooks/useSuperadminSubscriptionsActiveSubscribersConfirm';
import type {
  BulkWhatsappDispatchRequestDto,
  BulkWhatsappDispatchResponseDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/schemas/SuperadminSubscriptionsActiveSubscribersSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';
import {
  buildBulkWhatsAppUrl,
  sanitizeBulkWhatsAppPhone,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsBulkWhatsAppUtils';

export type PresetTemplateId = 'renewal_notice' | 'payment_alert' | 'platform_update';

export interface BulkWhatsAppFormValues {
  message: string;
  includeOverdueOnly: boolean;
}

export interface UseBulkWhatsAppArgs {
  isOpen: boolean;
  onClose: () => void;
  subscribers: readonly SuperadminSubscriptionRecord[];
  onDispatchBatch?: (payload: BulkWhatsappDispatchRequestDto) => Promise<BulkWhatsappDispatchResponseDto>;
}

export function useSuperadminSubscriptionsBulkWhatsApp({
  isOpen,
  onClose,
  subscribers,
  onDispatchBatch,
}: UseBulkWhatsAppArgs) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const locale = useLocale();
  const confirm = useSuperadminSubscriptionsActiveSubscribersConfirm();

  const presetTemplates = useMemo(
    () => [
      { id: 'renewal_notice' as PresetTemplateId, title: t('COPY.WA_TEMPLATE_RENEWAL_TITLE'), text: t('COPY.WA_TEMPLATE_RENEWAL_BODY') },
      { id: 'payment_alert' as PresetTemplateId, title: t('COPY.WA_TEMPLATE_PAYMENT_TITLE'), text: t('COPY.WA_TEMPLATE_PAYMENT_BODY') },
      { id: 'platform_update' as PresetTemplateId, title: t('COPY.WA_TEMPLATE_UPDATE_TITLE'), text: t('COPY.WA_TEMPLATE_UPDATE_BODY') },
    ],
    [t],
  );

  const formSchema = useMemo(
    () =>
      z.object({
        message: z.string().trim().min(1, t('COPY.WA_MESSAGE_REQUIRED')).max(1000, t('COPY.WA_MESSAGE_TOO_LONG')),
        includeOverdueOnly: z.boolean(),
      }),
    [t],
  );

  const form = useForm<BulkWhatsAppFormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    defaultValues: { message: presetTemplates[0].text, includeOverdueOnly: false },
  });

  const [selectedTemplateId, setSelectedTemplateId] = useState<PresetTemplateId>('renewal_notice');
  const [lastBatch, setLastBatch] = useState<BulkWhatsappDispatchResponseDto | null>(null);
  const [openedIds, setOpenedIds] = useState<Set<string>>(new Set());

  const progressPercent = useMemo(
    () => (subscribers.length === 0 ? 0 : Math.round((openedIds.size / subscribers.length) * 100)),
    [openedIds.size, subscribers.length],
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const selectTemplate = (tplId: PresetTemplateId, text: string) => {
    setSelectedTemplateId(tplId);
    form.setValue('message', text, { shouldDirty: true, shouldValidate: true });
  };

  const getValidMessage = async (): Promise<string | null> => {
    const valid = await form.trigger('message', { shouldFocus: true });
    return valid ? form.getValues('message').trim() : null;
  };

  const handleOpenChat = async (sub: SuperadminSubscriptionRecord) => {
    const validMessage = await getValidMessage();
    if (!validMessage) return;
    const phone = sanitizeBulkWhatsAppPhone(sub.phone);
    if (!phone) {
      toast.error(t('COPY.WA_INVALID_PHONE', { tenant: sub.tenant || t('COPY.WA_DEFAULT_PARTNER') }), {
        id: 'superadmin:active_subscribers:whatsapp-invalid-phone',
      });
      return;
    }
    const url = buildBulkWhatsAppUrl(phone, validMessage, sub, locale, {
      partner: t('COPY.WA_DEFAULT_PARTNER'),
      plan: t('COPY.WA_DEFAULT_PLAN'),
      status: t('COPY.STATUS_PAID'),
    });
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    setOpenedIds((prev) => new Set(prev).add(sub.id));
  };

  const handleOpenNextPending = () => {
    const nextPending = subscribers.find((s) => !openedIds.has(s.id));
    if (nextPending) void handleOpenChat(nextPending);
  };

  const handleDispatchBatch = form.handleSubmit(async (values) => {
    if (!onDispatchBatch || subscribers.length === 0) return;
    const approved = await confirm(t('COPY.WA_DISPATCH_CONFIRM_BODY', { count: subscribers.length }), {
      title: t('COPY.WA_DISPATCH_CONFIRM_TITLE'),
      confirmLabel: t('COPY.WA_DISPATCH_CONFIRM_BUTTON'),
      cancelLabel: t('COPY.CANCEL'),
      destructive: false,
    });
    if (!approved) return;
    try {
      const res = await onDispatchBatch({
        subscriberIds: subscribers.slice(0, 200).map((s) => s.id),
        templateKey: selectedTemplateId.toUpperCase(),
        message: values.message.trim(),
        includeOverdueOnly: values.includeOverdueOnly,
      });
      setLastBatch(res);
    } catch {
      // Mutation hook displays deduplicated localized error toast.
    }
  });

  return {
    locale, form, presetTemplates, selectedTemplateId, messageError: form.formState.errors.message?.message ?? null,
    lastBatch, openedIds, progressPercent, selectTemplate, handleOpenChat, handleOpenNextPending, handleDispatchBatch,
  };
}
