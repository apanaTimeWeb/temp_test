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

export async function fetchAdminSecurityPolicy() {
  return apiFetch<AdminSecurityPolicyRecord>(ADMIN_SETTINGS_SECURITY_API.GET, { method: 'GET' });
}

export async function upsertAdminSecurityPolicy(
  body: {
    mfaRequired?: boolean;
    sessionTimeoutMinutes?: number;
    maxFailedAttempts?: number;
    ipAllowlist?: string[];
  },
  idempotencyKey: string,
) {
  return apiFetch<AdminSecurityPolicyRecord>(ADMIN_SETTINGS_SECURITY_API.UPDATE, {
    method: 'PUT',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function fetchAdminSecurityFraudAlerts(branchId?: string) {
  const params = new URLSearchParams({ limit: '100' });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  return apiFetch<unknown[]>(`${ADMIN_SETTINGS_SECURITY_API.FRAUD_ALERTS}?${params.toString()}`, { method: 'GET' });
}

export async function fetchAdminSecuritySessions() {
  return apiFetch<AdminSecuritySessionRecord[]>(`${ADMIN_SETTINGS_SECURITY_API.SESSIONS}?limit=100`, { method: 'GET' });
}

export async function revokeAdminSecuritySession(sessionId: string, idempotencyKey: string) {
  return apiFetch<{ id: string }>(ADMIN_SETTINGS_SECURITY_API.REVOKE_SESSION(sessionId), {
    method: 'DELETE',
    idempotencyKey,
  });
}

export async function revokeOtherAdminSecuritySessions(idempotencyKey: string, scope: 'other' | 'all' = 'other') {
  return apiFetch<{ revokedCount: number }>(`${ADMIN_SETTINGS_SECURITY_API.SESSIONS}?scope=${encodeURIComponent(scope)}`, {
    method: 'DELETE',
    idempotencyKey,
  });
}

export async function fetchAdminSecurityFailedLogins() {
  return apiFetch<AdminSecurityFailedLoginRecord[]>(`${ADMIN_SETTINGS_SECURITY_API.FAILED_LOGINS}?limit=100`, { method: 'GET' });
}

export async function fetchAdminSecurityManagedUsers() {
  return apiFetch<AdminSecurityManagedUserRecord[]>(`${ADMIN_SETTINGS_SECURITY_API.USERS}?limit=100`, { method: 'GET' });
}

export async function updateAdminSecurityUserStatus(
  userId: string,
  body: { status: 'ACTIVE' | 'LOCKED'; reason?: string },
  idempotencyKey: string,
) {
  return apiFetch<AdminSecurityManagedUserRecord>(ADMIN_SETTINGS_SECURITY_API.UPDATE_USER_STATUS(userId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function fetchAdminSecurityEvents(category: AdminSecurityEventFilter = 'all') {
  const params = new URLSearchParams({ limit: '100' });
  if (category !== 'all') {
    params.set('category', category);
  }
  return apiFetch<AdminSecurityEvent[]>(`${ADMIN_SETTINGS_SECURITY_API.EVENTS}?${params.toString()}`, { method: 'GET' });
}
