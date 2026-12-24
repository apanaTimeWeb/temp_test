// RESPONSIBILITY: Live API client for Superadmin Notification & Communication Center.
// FLOW: Hooks -> api/superadmin_communication_notification_center.api.ts -> @/lib/api -> ApiResponse<T>.

import { apiFetch } from '@/lib/api';
import { extractNotificationCenterArray } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/utils/SuperadminCommunicationNotificationCenterEnvelope';
import { NotificationCenterRequestError } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/utils/SuperadminCommunicationNotificationCenterError';
import type { ApiResponse } from '@/lib/api';
import { SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/config/superadmin_communication_notification_center.url_config';
import type {
  DispatchNotificationDto,
  NotificationRecord,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';

export interface NotificationFilterParams {
  category?: string;
  channel?: string;
  status?: string;
  targetScope?: string;
  search?: string;
  page?: number;
  limit?: number;
}

/** API contract status for communication_notification_center */
export const SUPERADMINCOMMUNICATIONNOTIFICATIONCENTER_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API,
} as const;

const UNSAFE_API_MSG_RE = /postgres|sql|syntax|stack|exception|at\s+\w+|econnrefused|timeout\s+of/i;
function safeApiError(res: unknown, fallback: string): string {
  const msg = res && typeof res === 'object' ? (res as { message?: unknown }).message : undefined;
  return typeof msg === 'string' && msg.trim() && msg.trim().length <= 180 && !UNSAFE_API_MSG_RE.test(msg) ? msg.trim() : fallback;
}
function toRequestError(res: unknown, fallback: string): NotificationCenterRequestError {
  const obj = res && typeof res === 'object' ? (res as { statusCode?: unknown; errorCode?: unknown }) : undefined;
  const statusCode = typeof obj?.statusCode === 'number' ? obj.statusCode : undefined;
  const errorCode = typeof obj?.errorCode === 'string' ? obj.errorCode : undefined;
  return new NotificationCenterRequestError(safeApiError(res, fallback), statusCode, errorCode);
}

function unwrapNotificationPayload(res: unknown): Record<string, unknown> | null {
  if (!res || typeof res !== 'object') return null;
  const record = res as Record<string, unknown>;
  if ('success' in record && record.success === false) return null;
  if ('data' in record && record.data && typeof record.data === 'object' && !Array.isArray(record.data)) {
    return record.data as Record<string, unknown>;
  }
  return record;
}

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
  const items = extractNotificationCenterArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((item) => normalizeNotificationRecord((item ?? {}) as Record<string, unknown>)),
    };
  }
  if (res && res.success && Array.isArray(res.data)) return res as ApiResponse<NotificationRecord[]>;
  throw toRequestError(res, 'Failed to load notifications');
}

/** Dispatch a new global or account-specific notification with Idempotency-Key */
export async function dispatchSuperadminNotification(
  dto: DispatchNotificationDto,
  idempotencyKey: string
): Promise<ApiResponse<NotificationRecord>> {
  const res = await apiFetch<unknown>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.dispatch, {
    method: 'POST',
    idempotencyKey,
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
      ...(dto.testRecipient?.email?.trim() || dto.testRecipient?.phone?.trim()
        ? {
            testRecipient: {
              ...(dto.testRecipient.email?.trim() ? { email: dto.testRecipient.email.trim() } : {}),
              ...(dto.testRecipient.phone?.trim() ? { phone: dto.testRecipient.phone.trim() } : {}),
            },
          }
        : {}),
    }),
  });
  const unwrapped = unwrapNotificationPayload(res);
  if (unwrapped && 'id' in unwrapped) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: normalizeNotificationRecord(unwrapped),
    };
  }
  throw toRequestError(res, 'Failed to dispatch notification');
}

/** Retry a failed notification transmission with Idempotency-Key */
export async function retrySuperadminNotification(
  id: string,
  idempotencyKey: string
): Promise<ApiResponse<NotificationRecord>> {
  const res = await apiFetch<unknown>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.retry(id), {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
  });
  const unwrapped = unwrapNotificationPayload(res);
  if (unwrapped && 'id' in unwrapped) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: normalizeNotificationRecord(unwrapped),
    };
  }
  throw toRequestError(res, 'Failed to retry notification');
}
