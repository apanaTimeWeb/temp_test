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

export async function fetchManagerNotifications(
  branchId?: string,
): Promise<ApiResponse<ManagerNotificationRawRecord[]>> {
  const url = withBranchQuery(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST, {
    limit: String(MANAGER_NOTIFICATION_CENTER_LIMITS.LIST_LIMIT_MAX),
    branchId,
  });
  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerNotificationsListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerNotificationRawRecord[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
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
): Promise<ApiResponse<ManagerNotificationRawRecord>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_READ(id), {
    method: 'PATCH',
    idempotencyKey,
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
