import { ADMIN_SETTINGS_PROFILE_API } from '@/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminProfile() {
  return apiFetch<Record<string, unknown>>(ADMIN_SETTINGS_PROFILE_API.GET, { method: 'GET' });
}

export async function updateAdminProfile(
  body: {
    libraryName: string;
    contactEmail: string;
    contactPhone: string;
  },
  idempotencyKey?: string
) {
  return apiFetch<unknown>(ADMIN_SETTINGS_PROFILE_API.UPDATE, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function updateAdminSettingsProfilePassword(
  body: { currentPassword: string; newPassword: string; confirmPassword: string },
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(ADMIN_SETTINGS_PROFILE_API.CHANGE_PASSWORD, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
