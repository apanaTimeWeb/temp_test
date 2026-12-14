import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_manager/manager_communication/communication_notification_center/config/manager_communication_notification_center.url_config';
import {
  ManagerNotificationItemSchema,
  ManagerNotificationMembersListSchema,
  ManagerNotificationsClearAllSchema,
  ManagerNotificationsListSchema,
  type ManagerNotificationRawRecord,
  type ManagerNotificationsClearAllResult,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/schemas/ManagerCommunicationNotificationCenterApiSchema';
import type { ManagerCommunicationNotificationCenterMemberOption } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from notification center service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export async function fetchManagerNotifications(): Promise<ApiResponse<ManagerNotificationRawRecord[]>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerNotificationsListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerNotificationRawRecord[]>(res.requestId);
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

export async function clearAllManagerNotifications(
  idempotencyKey: string,
): Promise<ApiResponse<ManagerNotificationsClearAllResult>> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.CLEAR_ALL, {
    method: 'POST',
    idempotencyKey,
  });
  if (!res.success) return res;
  const parsed = ManagerNotificationsClearAllSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerNotificationsClearAllResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function fetchManagerNotificationMembers(): Promise<
  ApiResponse<ManagerCommunicationNotificationCenterMemberOption[]>
> {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MEMBERS_DIRECTORY, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerNotificationMembersListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerCommunicationNotificationCenterMemberOption[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
