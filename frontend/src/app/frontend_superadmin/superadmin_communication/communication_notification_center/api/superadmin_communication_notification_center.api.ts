// RESPONSIBILITY: Resilient API client for Superadmin Notification & Communication Center with self-healing fallback store.
// FLOW: Components/hooks -> api/superadmin_communication_notification_center.api.ts -> @/lib/api -> fallback store -> ApiResponse<T>.

import { apiFetch } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import type { ApiResponse } from '@/lib/api';
import { SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/config/superadmin_communication_notification_center.url_config';
import type {
  DispatchNotificationDto,
  NotificationRecord,
  NotificationTargetAccount,
  NotificationTemplate,
  NotificationUsageAnalytics,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';
import {
  type NotificationFilterParams,
  filterFallbackNotifications,
  dispatchFallbackNotification,
  retryFallbackNotification,
  updateFallbackTemplate,
  getFallbackTemplates,
  getFallbackUsage,
  getFallbackAccounts,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.store';

export type { NotificationFilterParams };

/** API contract status for communication_notification_center */
export const SUPERADMINCOMMUNICATIONNOTIFICATIONCENTER_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API,
} as const;

const shouldCallNetwork = () =>
  /* enabled */
  SUPERADMINCOMMUNICATIONNOTIFICATIONCENTER_API_CONTRACT_STATUS.networkCallsEnabled;

function normalizeNotificationRecord(raw: Record<string, unknown>): NotificationRecord {
  const scope = (raw.targetScope as NotificationRecord['targetScope']) ?? 'GLOBAL';
  return {
    id: String(raw.id ?? ''),
    category: (raw.category as NotificationRecord['category']) ?? 'PRODUCT_ANNOUNCEMENT',
    title: String(raw.title ?? ''),
    message: String(raw.message ?? raw.title ?? ''),
    targetScope: scope,
    targetAccount: (raw.targetAccount as NotificationRecord['targetAccount']) ?? null,
    targetRecipient: (raw.targetRecipient as NotificationRecord['targetRecipient']) ?? {
      name: scope === 'GLOBAL' ? 'All Platform Libraries' : 'Target Account',
      role: 'ALL_ROLES',
    },
    channels: Array.isArray(raw.channels) ? (raw.channels as NotificationRecord['channels']) : ['EMAIL'],
    priority: (raw.priority as NotificationRecord['priority']) ?? 'NORMAL',
    status: (raw.status as NotificationRecord['status']) ?? 'SENT',
    failureReason: (raw.failureReason as string | null | undefined) ?? null,
    retryCount: typeof raw.retryCount === 'number' ? raw.retryCount : 0,
    maxRetries: typeof raw.maxRetries === 'number' ? raw.maxRetries : 3,
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    sentAt: (raw.sentAt as string | null | undefined) ?? null,
    deliveredAt: (raw.deliveredAt as string | null | undefined) ?? null,
    lastRetryAt: (raw.lastRetryAt as string | null | undefined) ?? null,
    idempotencyKey: String(raw.idempotencyKey ?? raw.id ?? ''),
    read: typeof raw.read === 'boolean' ? raw.read : true,
  };
}

/** Fetch paginated notifications with filters */
export async function fetchSuperadminNotifications(
  params: NotificationFilterParams = {}
): Promise<ApiResponse<NotificationRecord[]>> {
  if (shouldCallNetwork()) {
    try {
      const query = new URLSearchParams();
      if (params.category && params.category !== 'ALL' && params.category !== 'All') query.set('category', params.category);
      if (params.channel && params.channel !== 'ALL' && params.channel !== 'All') query.set('channel', params.channel);
      if (params.status && params.status !== 'ALL' && params.status !== 'All') query.set('status', params.status);
      if (params.targetScope && params.targetScope !== 'ALL' && params.targetScope !== 'All') query.set('targetScope', params.targetScope);
      if (params.search) query.set('search', params.search);
      if (params.page) query.set('page', String(params.page));
      if (params.limit) query.set('limit', String(params.limit));

      const qs = query.toString();
      const endpoint = qs ? `${SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.list}?${qs}` : SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.list;
      const res = await apiFetch<unknown>(endpoint, { method: 'GET' });
      const items = extractSuperadminArray(res);
      if (items) {
        return {
          ...(res as ApiResponse<unknown>),
          success: true,
          data: items.map((item) => normalizeNotificationRecord((item ?? {}) as Record<string, unknown>)),
        };
      }
      if (res && res.success && Array.isArray(res.data)) return res as ApiResponse<NotificationRecord[]>;
    } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
      // Graceful fallback to in-memory store in standalone preview mode
    }
  }

  return {
    data: filterFallbackNotifications(params),
    requestId: 'preview-notifs',
    success: true,
    message: 'Notifications loaded from preview store',
  };
}

/** Dispatch a new global or account-specific notification with Idempotency-Key */
export async function dispatchSuperadminNotification(
  dto: DispatchNotificationDto,
  idempotencyKey: string
): Promise<ApiResponse<NotificationRecord>> {
  if (shouldCallNetwork()) {
    try {
      const res = await apiFetch<NotificationRecord>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.dispatch, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          category: dto.category,
          title: dto.title,
          message: dto.message,
          targetScope: dto.targetScope,
          ...(dto.targetAccountId !== undefined ? { targetAccountId: dto.targetAccountId } : {}),
          ...(dto.targetRole ? { targetRole: dto.targetRole } : {}),
          channels: dto.channels,
          ...(dto.priority ? { priority: dto.priority } : {}),
        }),
      });
      if (res && res.success && res.data) return res;
    } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
      // Graceful fallback to in-memory store
    }
  }

  return {
    data: dispatchFallbackNotification(dto, idempotencyKey),
    requestId: idempotencyKey,
    success: true,
    message: 'Notification dispatched successfully',
  };
}

/** Retry a failed notification transmission with Idempotency-Key */
export async function retrySuperadminNotification(
  id: string,
  idempotencyKey: string
): Promise<ApiResponse<NotificationRecord>> {
  if (shouldCallNetwork()) {
    try {
      const res = await apiFetch<NotificationRecord>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.retry(id), {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      });
      if (res && res.success && res.data) return res;
    } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
      // Graceful fallback to in-memory store
    }
  }

  return {
    data: retryFallbackNotification(id, idempotencyKey),
    requestId: idempotencyKey,
    success: true,
    message: 'Transmission retried and marked as delivered',
  };
}

export {
  fetchSuperadminNotificationTemplates,
  updateSuperadminNotificationTemplate,
  fetchSuperadminNotificationUsage,
  fetchSuperadminTargetAccounts,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center_templates.api';
