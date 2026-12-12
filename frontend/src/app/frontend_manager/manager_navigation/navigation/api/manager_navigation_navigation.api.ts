import { MANAGER_NAVIGATION_NAVIGATION_API } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerHeaderNotifications() {
  return apiFetch<unknown>(MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATIONS_LIST, { method: 'GET' });
}

export async function markManagerHeaderNotificationRead(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATION_READ(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}

export async function clearAllManagerHeaderNotifications(idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATIONS_CLEAR_ALL, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}
