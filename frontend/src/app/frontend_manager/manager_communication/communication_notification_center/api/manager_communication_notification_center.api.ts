// RESPONSIBILITY: Typed API client for manager notification center with Zod validation and branchId forwarding.

import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_manager/manager_communication/communication_notification_center/config/manager_communication_notification_center.url_config';
import {
  MANAGER_NOTIFICATION_CENTER_HTTP_STATUS,
  MANAGER_NOTIFICATION_CENTER_LIMITS,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/constants/ManagerCommunicationNotificationCenterConstants';
import {
  ManagerNotificationDismissSchema,
  ManagerNotificationItemSchema,
  ManagerNotificationMembersListSchema,
  ManagerNotificationQuickTemplatesListSchema,
  ManagerNotificationsClearAllSchema,
  ManagerNotificationsListSchema,
  type ManagerNotificationDismissResult,
  type ManagerNotificationQuickTemplateRecord,
  type ManagerNotificationRawRecord,
  type ManagerNotificationsClearAllResult,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/schemas/ManagerCommunicationNotificationCenterApiSchema';
import type {
  ManagerCommunicationNotificationCenterMemberOption,
  NotificationCenterChannel,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

export interface SendManagerNotificationPayload {
  branchId?: string;
  recipient: string;
  type: string;
  channel: NotificationCenterChannel;
  message: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  recipientPhone?: string;
  recipientEmail?: string;
}

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'INVALID_RESPONSE_SCHEMA',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.BAD_GATEWAY,
    requestId,
  };
  return failure;
}

function withBranchQuery(base: string, params: Record<string, string | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value?.trim()) qs.set(key, value.trim());
  }
  const encoded = qs.toString();
  return encoded ? `${base}?${encoded}` : base;
}

export type FetchManagerNotificationsResult = ApiResponse<ManagerNotificationRawRecord[]> & {
  isTruncated?: boolean;
  totalCount?: number;
};

export async function fetchManagerNotifications(
  branchId?: string,
  view?: 'inbox' | 'history',
): Promise<FetchManagerNotificationsResult> {
  const MAX_PAGES = 20;
  const pageSize = MANAGER_NOTIFICATION_CENTER_LIMITS.LIST_LIMIT_MAX;
  const collected: ManagerNotificationRawRecord[] = [];
  let firstRequestId = '';
  let firstMessage = 'OK';
  let lastMeta: Record<string, unknown> | undefined;
  let lastHasMore = false;
  let pagesFetched = 0;

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const url = withBranchQuery(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST, {
      limit: String(pageSize),
      ...(page > 1 ? { page: String(page) } : {}),
      branchId,
      view,
    });
    const res = await apiFetch<unknown>(url, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerNotificationsListSchema.safeParse(res.data);
    if (!parsed.success) {
      return invalidContractResponse<ManagerNotificationRawRecord[]>(res.requestId);
    }
    if (!firstRequestId) {
      firstRequestId = res.requestId;
      firstMessage = res.message;
    }
    collected.push(...parsed.data);
    pagesFetched = page;
    const meta = (res as { meta?: { total?: number; hasNextPage?: boolean; totalPages?: number } }).meta;
    lastMeta = meta as Record<string, unknown> | undefined;
    const hasMore = meta?.hasNextPage === true || (typeof meta?.totalPages === 'number' && page < meta.totalPages);
    lastHasMore = hasMore;
    if (!hasMore) break;
  }

  const totalFromMeta = typeof lastMeta?.total === 'number' ? lastMeta.total : undefined;
  const isTruncated =
    (typeof totalFromMeta === 'number' && totalFromMeta > collected.length) ||
    (pagesFetched >= MAX_PAGES && lastHasMore);

  return {
    success: true,
    message: firstMessage,
    data: collected,
    requestId: firstRequestId,
    isTruncated,
    ...(typeof totalFromMeta === 'number' ? { totalCount: totalFromMeta } : {}),
    ...(lastMeta ? { meta: lastMeta } : {}),
  } as FetchManagerNotificationsResult;
}

export async function sendManagerNotification(
  body: SendManagerNotificationPayload,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerNotificationRawRecord>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.SEND, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerNotificationItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerNotificationRawRecord>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function markManagerNotificationRead(
  id: string,
  idempotencyKey: string,
  isRead = true,
): Promise<ApiResponse<ManagerNotificationRawRecord>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_READ(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ isRead }),
  });
  if (!res.success) return res;
  const parsed = ManagerNotificationItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerNotificationRawRecord>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function dismissManagerNotification(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerNotificationDismissResult>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.DISMISS(id), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) return res;
  const parsed = ManagerNotificationDismissSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerNotificationDismissResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function clearAllManagerNotifications(
  idempotencyKey: string,
  branchId?: string,
): Promise<ApiResponse<ManagerNotificationsClearAllResult>> {
  const url = withBranchQuery(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.CLEAR_ALL, { branchId });
  const res = await apiFetch<unknown>(url, { method: 'POST', idempotencyKey });
  if (!res.success) return res;
  const parsed = ManagerNotificationsClearAllSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerNotificationsClearAllResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function fetchManagerNotificationMembers(
  branchId?: string,
): Promise<ApiResponse<ManagerCommunicationNotificationCenterMemberOption[]>> {
  const url = withBranchQuery(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MEMBERS_DIRECTORY, {
    branchId,
  });
  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerNotificationMembersListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerCommunicationNotificationCenterMemberOption[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function fetchManagerQuickTemplates(): Promise<
  ApiResponse<ManagerNotificationQuickTemplateRecord[]>
> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.QUICK_TEMPLATES, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerNotificationQuickTemplatesListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerNotificationQuickTemplateRecord[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
