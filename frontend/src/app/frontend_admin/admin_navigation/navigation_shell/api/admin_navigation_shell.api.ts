import { ADMIN_NAVIGATION_SHELL_API } from '@/app/frontend_admin/admin_navigation/navigation_shell/config/admin_navigation_shell.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

function buildBranchQuery(branchId?: string): string {
  return branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
}

export async function fetchAdminNavigationBranches(branchId?: string): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(`${ADMIN_NAVIGATION_SHELL_API.BRANCHES}${buildBranchQuery(branchId)}`, { method: 'GET' });
}

export async function fetchAdminNavigationNotifications(branchId?: string): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(`${ADMIN_NAVIGATION_SHELL_API.NOTIFICATIONS}${buildBranchQuery(branchId)}`, { method: 'GET' });
}

export async function markAllAdminNavigationNotificationsRead(branchId?: string, idempotencyKey?: string): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(`${ADMIN_NAVIGATION_SHELL_API.NOTIFICATIONS_MARK_ALL_READ}${buildBranchQuery(branchId)}`, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}

export async function markAdminNavigationNotificationRead(id: string, idempotencyKey?: string): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(ADMIN_NAVIGATION_SHELL_API.NOTIFICATION_MARK_READ(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}
