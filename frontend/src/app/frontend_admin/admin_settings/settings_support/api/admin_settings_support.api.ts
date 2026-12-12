import { ADMIN_SETTINGS_SUPPORT_API } from '@/app/frontend_admin/admin_settings/settings_support/config/admin_settings_support.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminSupportTickets(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_SETTINGS_SUPPORT_API.LIST}${qs}`, { method: 'GET' });
}

export async function createAdminSupportTicket(
  body: {
    branchId: string;
    category: string;
    priority: string;
    subject: string;
    description: string;
  },
  idempotencyKey?: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_SETTINGS_SUPPORT_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
