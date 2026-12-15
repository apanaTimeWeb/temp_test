import { ADMIN_SETTINGS_PROFILE_API } from '@/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config';
import type {
  AdminProfileLoginHistoryRecord,
  AdminProfileSessionRecord,
  AdminProfileSubscriptionSummary,
} from '@/app/frontend_admin/admin_settings/settings_profile/types/AdminSettingsProfileTypes';
import { apiFetch } from '@/lib/api';

export async function fetchAdminProfile() {
  return apiFetch<Record<string, unknown>>(ADMIN_SETTINGS_PROFILE_API.GET, { method: 'GET' });
}

export async function updateAdminProfile(
  body: {
    libraryName: string;
    contactEmail: string;
    contactPhone: string;
    bio?: string;
  },
  idempotencyKey: string
) {
  return apiFetch<unknown>(ADMIN_SETTINGS_PROFILE_API.UPDATE, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function updateAdminSettingsProfilePassword(
  body: { currentPassword: string; newPassword: string; confirmPassword: string },
  idempotencyKey: string,
) {
  return apiFetch<unknown>(ADMIN_SETTINGS_PROFILE_API.CHANGE_PASSWORD, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function fetchAdminProfileSessions() {
  return apiFetch<AdminProfileSessionRecord[]>(ADMIN_SETTINGS_PROFILE_API.SESSIONS, { method: 'GET' });
}

export async function revokeAdminProfileSession(sessionId: string, idempotencyKey: string) {
  return apiFetch<{ id: string }>(ADMIN_SETTINGS_PROFILE_API.REVOKE_SESSION(sessionId), {
    method: 'DELETE',
    idempotencyKey,
  });
}

export async function fetchAdminProfileLoginHistory() {
  return apiFetch<AdminProfileLoginHistoryRecord[]>(ADMIN_SETTINGS_PROFILE_API.HISTORY, { method: 'GET' });
}

export async function fetchAdminProfileSubscription() {
  return apiFetch<AdminProfileSubscriptionSummary>(ADMIN_SETTINGS_PROFILE_API.SUBSCRIPTION, { method: 'GET' });
}
