import { MANAGER_SETTINGS_SECURITY_API } from '@/app/frontend_manager/manager_settings/settings_security/config/manager_settings_security.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerSecuritySettings() {
  return apiFetch<Record<string, unknown>>(MANAGER_SETTINGS_SECURITY_API.SECURITY, { method: 'GET' });
}

export async function updateManagerSecuritySettings(
  body: { mfaRequired: boolean },
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(MANAGER_SETTINGS_SECURITY_API.SECURITY, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function changeManagerPassword(
  body: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  },
  idempotencyKey?: string,
) {
  return apiFetch<{ updated: boolean; mustChangePassword: boolean }>(MANAGER_SETTINGS_SECURITY_API.PASSWORD, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
