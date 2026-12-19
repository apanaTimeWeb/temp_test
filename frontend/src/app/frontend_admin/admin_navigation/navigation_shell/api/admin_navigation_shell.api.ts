import { ADMIN_NAVIGATION_SHELL_API } from '@/app/frontend_admin/admin_navigation/navigation_shell/config/admin_navigation_shell.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminNavigationBranches(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_NAVIGATION_SHELL_API.BRANCHES}${qs}`, { method: 'GET' });
}

export async function fetchAdminNavigationNotifications(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_NAVIGATION_SHELL_API.NOTIFICATIONS}${qs}`, { method: 'GET' });
}

export async function markAllAdminNavigationNotificationsRead(branchId?: string, idempotencyKey?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_NAVIGATION_SHELL_API.NOTIFICATIONS_MARK_ALL_READ}${qs}`, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}

export async function markAdminNavigationNotificationRead(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(ADMIN_NAVIGATION_SHELL_API.NOTIFICATION_MARK_READ(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}
