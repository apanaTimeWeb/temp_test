import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_manager/manager_communication/communication_notification_center/config/manager_communication_notification_center.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerNotifications() {
  return apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST, { method: 'GET' });
}

export async function markManagerNotificationRead(id: string) {
  return apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_READ(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
  });
}

export async function clearAllManagerNotifications() {
  return apiFetch<unknown>(MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.CLEAR_ALL, {
    method: 'POST',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
  });
}
