// RESPONSIBILITY: Session-scoped TanStack Query v5 mutation hooks for Notification Center.
import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  dispatchSuperadminNotification,
  retrySuperadminNotification,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.api';
import {
  updateSuperadminNotificationTemplate,
  topUpSuperadminTenantWallet,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center_templates.api';
import { SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.query_keys';
import { readNotificationCenterScope } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/utils/SuperadminCommunicationNotificationCenterEnvelope';
import {
  NotificationCenterRequestError,
  formatNotificationCenterErrorTag,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/utils/SuperadminCommunicationNotificationCenterError';
import type { DispatchNotificationDto, NotificationTemplate } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';

export function useDispatchNotificationMutation() {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readNotificationCenterScope(), []);
  return useMutation({
    mutationFn: async ({ dto, idempotencyKey }: { dto: DispatchNotificationDto; idempotencyKey: string }) => {
      const res = await dispatchSuperadminNotification(dto, idempotencyKey);
      if (!res.success) throw new NotificationCenterRequestError('DISPATCH_FAILED', res.statusCode, res.errorCode);
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(t('TOAST_DISPATCH_SUCCESS', { id: data.id }), { id: `dispatch-success-${data.id}` });
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedLists(scope) });
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedUsage(scope) });
    },
    onError: (err) => { toast.error(`${t('TOAST_DISPATCH_ERROR')}${formatNotificationCenterErrorTag(err)}`, { id: 'dispatch-error' }); },
  });
}

export function useRetryNotificationMutation() {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readNotificationCenterScope(), []);
  return useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const res = await retrySuperadminNotification(id, idempotencyKey);
      if (!res.success) throw new NotificationCenterRequestError('RETRY_FAILED', res.statusCode, res.errorCode);
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(t('TOAST_RETRY_SUCCESS', { status: data.status }), { id: `retry-success-${data.id}` });
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedLists(scope) });
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedUsage(scope) });
    },
    onError: (err) => { toast.error(`${t('TOAST_RETRY_ERROR')}${formatNotificationCenterErrorTag(err)}`, { id: 'retry-error' }); },
  });
}

export function useUpdateTemplateMutation() {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readNotificationCenterScope(), []);
  return useMutation({
    mutationFn: async ({ id, payload, idempotencyKey }: { id: string; payload: Partial<NotificationTemplate>; idempotencyKey: string }) => {
      const res = await updateSuperadminNotificationTemplate(id, payload, idempotencyKey);
      if (!res.success) throw new NotificationCenterRequestError('TEMPLATE_UPDATE_FAILED', res.statusCode, res.errorCode);
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(t('TOAST_TEMPLATE_UPDATED', { name: data.name }), { id: `template-update-${data.id}` });
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedTemplates(scope) });
    },
    onError: (err) => { toast.error(`${t('TOAST_TEMPLATE_ERROR')}${formatNotificationCenterErrorTag(err)}`, { id: 'template-error' }); },
  });
}

export function useTopUpTenantWalletMutation() {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readNotificationCenterScope(), []);
  return useMutation({
    mutationFn: async ({ libraryId, amountInr, idempotencyKey }: { libraryId: string; amountInr: number; idempotencyKey: string }) => {
      const res = await topUpSuperadminTenantWallet(libraryId, amountInr, idempotencyKey);
      if (!res.success) throw new NotificationCenterRequestError('WALLET_TOPUP_FAILED', res.statusCode, res.errorCode);
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(t('TOAST_WALLET_TOPPED_UP', { tenant: data.tenant, balance: data.balance.toLocaleString('en-IN') }), { id: `wallet-topup-${data.id}` });
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedWallets(scope) });
    },
    onError: (err) => { toast.error(`${t('TOAST_WALLET_ERROR')}${formatNotificationCenterErrorTag(err)}`, { id: 'wallet-topup-error' }); },
  });
}
