import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_manager/manager_communication/communication_notification_center/config/manager_communication_notification_center.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerNotifications() {
  return apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST, { method: 'GET' });
}

export async function markManagerNotificationRead(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_READ(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}

export async function clearAllManagerNotifications(idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.CLEAR_ALL, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}

export async function fetchManagerNotificationMembers() {
  return apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MEMBERS_DIRECTORY, { method: 'GET' });
}
