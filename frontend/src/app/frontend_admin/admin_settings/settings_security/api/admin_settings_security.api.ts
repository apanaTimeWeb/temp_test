import { ADMIN_SETTINGS_SECURITY_API } from '@/app/frontend_admin/admin_settings/settings_security/config/admin_settings_security.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminSecurityPolicy() {
  return apiFetch<unknown>(ADMIN_SETTINGS_SECURITY_API.GET, { method: 'GET' });
}

export async function upsertAdminSecurityPolicy(
  body: Record<string, unknown>,
  idempotencyKey: string,
) {
  return apiFetch<unknown>(ADMIN_SETTINGS_SECURITY_API.UPDATE, {
    method: 'PUT',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function fetchAdminSecurityFraudAlerts(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_SETTINGS_SECURITY_API.FRAUD_ALERTS}${qs}`, { method: 'GET' });
}
