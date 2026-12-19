import { ADMIN_SETTINGS_SECURITY_API } from '@/app/frontend_admin/admin_settings/settings_security/config/admin_settings_security.url_config';
import type {
  AdminSecurityEvent,
  AdminSecurityEventFilter,
  AdminSecurityFailedLoginRecord,
  AdminSecurityManagedUserRecord,
  AdminSecurityPolicyRecord,
  AdminSecuritySessionRecord,
} from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

export async function fetchAdminSecurityPolicy(): Promise<ApiResponse<AdminSecurityPolicyRecord>> {
  return apiFetch<ApiResponse<AdminSecurityPolicyRecord>>(ADMIN_SETTINGS_SECURITY_API.GET, { method: 'GET' });
}

export async function upsertAdminSecurityPolicy(
  body: {
    mfaRequired?: boolean;
    sessionTimeoutMinutes?: number;
    maxFailedAttempts?: number;
    ipAllowlist?: string[];
  },
  idempotencyKey: string,
): Promise<ApiResponse<AdminSecurityPolicyRecord>> {
  return apiFetch<ApiResponse<AdminSecurityPolicyRecord>>(ADMIN_SETTINGS_SECURITY_API.UPDATE, {
    method: 'PUT',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function fetchAdminSecurityFraudAlerts(branchId?: string): Promise<ApiResponse<unknown[]>> {
  const params = new URLSearchParams({ limit: '100' });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  return apiFetch<ApiResponse<unknown[]>>(`${ADMIN_SETTINGS_SECURITY_API.FRAUD_ALERTS}?${params.toString()}`, { method: 'GET' });
}

export async function fetchAdminSecuritySessions(): Promise<ApiResponse<AdminSecuritySessionRecord[]>> {
  return apiFetch<ApiResponse<AdminSecuritySessionRecord[]>>(`${ADMIN_SETTINGS_SECURITY_API.SESSIONS}?limit=100`, { method: 'GET' });
}

export async function revokeAdminSecuritySession(
  sessionId: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ id: string }>> {
  return apiFetch<ApiResponse<{ id: string }>>(ADMIN_SETTINGS_SECURITY_API.REVOKE_SESSION(sessionId), {
    method: 'DELETE',
    idempotencyKey,
  });
}

export async function revokeOtherAdminSecuritySessions(
  idempotencyKey: string,
  scope: 'other' | 'all' = 'other',
): Promise<ApiResponse<{ revokedCount: number }>> {
  return apiFetch<ApiResponse<{ revokedCount: number }>>(
    `${ADMIN_SETTINGS_SECURITY_API.SESSIONS}?scope=${encodeURIComponent(scope)}`,
    { method: 'DELETE', idempotencyKey },
  );
}

export async function fetchAdminSecurityFailedLogins(): Promise<ApiResponse<AdminSecurityFailedLoginRecord[]>> {
  return apiFetch<ApiResponse<AdminSecurityFailedLoginRecord[]>>(`${ADMIN_SETTINGS_SECURITY_API.FAILED_LOGINS}?limit=100`, { method: 'GET' });
}

export async function fetchAdminSecurityManagedUsers(): Promise<ApiResponse<AdminSecurityManagedUserRecord[]>> {
  return apiFetch<ApiResponse<AdminSecurityManagedUserRecord[]>>(`${ADMIN_SETTINGS_SECURITY_API.USERS}?limit=100`, { method: 'GET' });
}

export async function updateAdminSecurityUserStatus(
  userId: string,
  body: { status: 'ACTIVE' | 'LOCKED'; reason?: string },
  idempotencyKey: string,
): Promise<ApiResponse<AdminSecurityManagedUserRecord>> {
  return apiFetch<ApiResponse<AdminSecurityManagedUserRecord>>(ADMIN_SETTINGS_SECURITY_API.UPDATE_USER_STATUS(userId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function fetchAdminSecurityEvents(
  category: AdminSecurityEventFilter = 'all',
): Promise<ApiResponse<AdminSecurityEvent[]>> {
  const params = new URLSearchParams({ limit: '100' });
  if (category !== 'all') {
    params.set('category', category);
  }
  return apiFetch<ApiResponse<AdminSecurityEvent[]>>(`${ADMIN_SETTINGS_SECURITY_API.EVENTS}?${params.toString()}`, { method: 'GET' });
}
