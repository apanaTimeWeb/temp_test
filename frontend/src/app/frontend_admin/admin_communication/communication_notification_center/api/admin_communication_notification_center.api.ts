import { ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_admin/admin_communication/communication_notification_center/config/admin_communication_notification_center.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminNotifications(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}${qs}`, { method: 'GET' });
}

export async function markAllAdminNotificationsRead(branchId?: string, idempotencyKey?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_ALL_READ}${qs}`, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}

export async function markAdminNotificationRead(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_READ(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}
