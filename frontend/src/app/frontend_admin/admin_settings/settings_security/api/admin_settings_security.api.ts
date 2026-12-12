import { ADMIN_SETTINGS_SECURITY_API } from '@/app/frontend_admin/admin_settings/settings_security/config/admin_settings_security.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminSecurityPolicy() {
  return apiFetch<unknown>(ADMIN_SETTINGS_SECURITY_API.GET, { method: 'GET' });
}
