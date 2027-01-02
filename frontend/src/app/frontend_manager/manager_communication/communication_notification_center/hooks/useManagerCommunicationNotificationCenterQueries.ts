'use client';
// RESPONSIBILITY: Scoped TanStack Query v5 read hooks for history, members, quick templates, and send mutation.

import {
  fetchManagerNotificationMembers,
  fetchManagerNotifications,
  fetchManagerQuickTemplates,
  sendManagerNotification,
  type SendManagerNotificationPayload,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.api';
import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.query_keys';
import type { ManagerNotificationCenterTenantScope } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import {
  mapRawToHistoryRow,
  NotificationCenterRequestError,
  resolveNotificationCenterErrorKey,
  resolveNotificationCenterErrorMessage,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/utils/ManagerCommunicationNotificationCenterHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

export function useManagerNotificationCenterScope(): ManagerNotificationCenterTenantScope {
  const user = getCurrentUser('manager');
  return useMemo(
    () => ({
      tenantId: user?.tenantId ?? user?.libraryId,
      branchId: user?.branchId ?? undefined,
      userId: user?.id,
    }),
    [user?.branchId, user?.id, user?.libraryId, user?.tenantId],
  );
}

export function useManagerSendNotificationMutation() {
  const queryClient = useQueryClient();
  const tErrors = useTranslations('manager.manager_notification_center.errors');
  const scope = useManagerNotificationCenterScope();
  const sendKeyRef = useRef<string | null>(null);
  const lastPayloadRef = useRef<string | null>(null);

  return useMutation({
    mutationFn: async (payload: SendManagerNotificationPayload) => {
      const enriched = scope.branchId && !payload.branchId ? { ...payload, branchId: scope.branchId } : payload;
      const signature = JSON.stringify(enriched);
      if (lastPayloadRef.current !== signature) {
        sendKeyRef.current = null;
        lastPayloadRef.current = signature;
      }
      if (!sendKeyRef.current) sendKeyRef.current = createIdempotencyKey();
      const res = await sendManagerNotification(enriched, sendKeyRef.current);
      if (!res.success) {
        throw new NotificationCenterRequestError(res.statusCode, res.errorCode || 'SEND_FAILED', res.message);
      }
      return res.data;
    },
    onSuccess: async () => {
      sendKeyRef.current = null;
      lastPayloadRef.current = null;
      await queryClient.invalidateQueries({
        queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all(scope),
      });
    },
    onError: (err) => {
      toast.error(resolveNotificationCenterErrorMessage(err, tErrors, 'SEND_FAILED'), {
        id: 'manager-notif-send-error',
      });
    },
  });
}

export function useManagerNotificationHistoryData() {
  const tErrors = useTranslations('manager.manager_notification_center.errors');
  const scope = useManagerNotificationCenterScope();
  const query = useQuery({
    queryKey: [...MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.list(scope), 'history'],
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerNotifications(scope.branchId, 'history');
      if (!res.success) {
        throw new NotificationCenterRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED', res.message);
      }
      const totalFromMeta = typeof res.totalCount === 'number' ? res.totalCount : res.data.length;
      const isTruncated = Boolean(res.isTruncated || totalFromMeta > res.data.length);
      return {
        rows: res.data.map(mapRawToHistoryRow),
        isTruncated,
        totalCount: totalFromMeta,
      };
    },
  });
  const rows = query.data?.rows ?? [];
  return {
    historyRows: rows,
    isTruncated: Boolean(query.data?.isTruncated),
    totalCount: query.data?.totalCount ?? rows.length,
    isLoading: query.isLoading,
    isError: query.isError,
    errorKey: query.isError ? resolveNotificationCenterErrorKey(query.error, 'LOAD_FAILED') : null,
    errorMessage: query.isError ? resolveNotificationCenterErrorMessage(query.error, tErrors, 'LOAD_FAILED') : null,
    refetch: query.refetch,
  };
}

export function useManagerNotificationMemberOptions() {
  const scope = useManagerNotificationCenterScope();
  const query = useQuery({
    queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.members(scope),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerNotificationMembers(scope.branchId);
      if (!res.success) {
        throw new NotificationCenterRequestError(res.statusCode, res.errorCode || 'MEMBERS_LOAD_FAILED', res.message);
      }
      return res.data;
    },
  });
  return {
    members: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useManagerNotificationQuickTemplates() {
  const scope = useManagerNotificationCenterScope();
  const query = useQuery({
    queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.quickTemplates(scope),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerQuickTemplates();
      if (!res.success) {
        throw new NotificationCenterRequestError(res.statusCode, res.errorCode || 'TEMPLATES_LOAD_FAILED', res.message);
      }
      return res.data;
    },
  });
  return {
    templates: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
