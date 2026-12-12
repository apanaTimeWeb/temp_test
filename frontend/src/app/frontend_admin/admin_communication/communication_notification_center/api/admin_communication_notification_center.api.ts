import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminNotifications(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/communication/notifications${qs}`, { method: 'GET' });
}

export async function markAllAdminNotificationsRead(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/communication/notifications/mark-all-read${qs}`, {
    method: 'PATCH',
    idempotencyKey: createIdempotencyKey(),
  });
}

export async function markAdminNotificationRead(id: string) {
  return apiFetch<unknown>(`/api/v1/admin/communication/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
    idempotencyKey: createIdempotencyKey(),
  });
}
