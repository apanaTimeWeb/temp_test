import { ADMIN_SETTINGS_PROFILE_API } from '@/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config';
import type {
  AdminProfileLoginHistoryRecord,
  AdminProfileSessionRecord,
  AdminProfileSubscriptionSummary,
} from '@/app/frontend_admin/admin_settings/settings_profile/types/AdminSettingsProfileTypes';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

export async function fetchAdminProfile(): Promise<ApiResponse<Record<string, unknown>>> {
  return apiFetch<ApiResponse<Record<string, unknown>>>(ADMIN_SETTINGS_PROFILE_API.GET, { method: 'GET' });
}

export async function updateAdminProfile(
  body: {
    libraryName: string;
    contactEmail: string;
    contactPhone: string;
    bio?: string;
    businessTimezone?: string;
    currencyCode?: string;
    initials?: string;
    logoUrl?: string;
  },
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(ADMIN_SETTINGS_PROFILE_API.UPDATE, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function updateAdminAccount(
  body: { displayName: string },
  idempotencyKey: string,
): Promise<ApiResponse<Record<string, unknown>>> {
  return apiFetch<ApiResponse<Record<string, unknown>>>(ADMIN_SETTINGS_PROFILE_API.UPDATE_ACCOUNT, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function updateAdminSettingsProfilePassword(
  body: { currentPassword: string; newPassword: string; confirmPassword: string },
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(ADMIN_SETTINGS_PROFILE_API.CHANGE_PASSWORD, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function fetchAdminProfileSessions(): Promise<ApiResponse<AdminProfileSessionRecord[]>> {
  return apiFetch<ApiResponse<AdminProfileSessionRecord[]>>(ADMIN_SETTINGS_PROFILE_API.SESSIONS, { method: 'GET' });
}

export async function revokeAdminProfileSession(
  sessionId: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ id: string }>> {
  return apiFetch<ApiResponse<{ id: string }>>(ADMIN_SETTINGS_PROFILE_API.REVOKE_SESSION(sessionId), {
    method: 'DELETE',
    idempotencyKey,
  });
}

export async function fetchAdminProfileLoginHistory(): Promise<ApiResponse<AdminProfileLoginHistoryRecord[]>> {
  return apiFetch<ApiResponse<AdminProfileLoginHistoryRecord[]>>(ADMIN_SETTINGS_PROFILE_API.HISTORY, { method: 'GET' });
}

export async function fetchAdminProfileSubscription(): Promise<ApiResponse<AdminProfileSubscriptionSummary>> {
  return apiFetch<ApiResponse<AdminProfileSubscriptionSummary>>(ADMIN_SETTINGS_PROFILE_API.SUBSCRIPTION, { method: 'GET' });
}
