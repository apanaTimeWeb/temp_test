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

async function fetchAllSecurityPages<T>(baseUrl: string, baseParams: URLSearchParams): Promise<ApiResponse<T[]>> {
  const build = (p: number) => {
    const sp = new URLSearchParams(baseParams);
    sp.set('page', String(p));
    sp.set('limit', '100');
    return `${baseUrl}?${sp.toString()}`;
  };
  const first = await apiFetch<ApiResponse<T[]>>(build(1), { method: 'GET' });
  if (!first.success || !Array.isArray(first.data)) return first;
  const meta = (first as { meta?: { total?: number; totalPages?: number } }).meta;
  const totalPages = Math.min(50, Math.max(1, Number(meta?.totalPages ?? Math.ceil((meta?.total ?? first.data.length) / 100)) || 1));
  if (totalPages <= 1) return first;
  const byId = new Map<string, T>();
  const add = (rows: T[], offset: number) => rows.forEach((r, i) => {
    const key = r && typeof r === 'object' && 'id' in r && (r as { id?: unknown }).id != null ? String((r as { id: unknown }).id) : `${offset}-${i}`;
    byId.set(key, r);
  });
  add(first.data, 0);
  for (let p = 2; p <= totalPages; p++) {
    const next = await apiFetch<ApiResponse<T[]>>(build(p), { method: 'GET' });
    if (!next.success) return next;
    if (Array.isArray(next.data)) add(next.data, p * 100);
  }
  return { ...first, data: Array.from(byId.values()) };
}

export async function fetchAdminSecurityFraudAlerts(branchId?: string): Promise<ApiResponse<unknown[]>> {
  const params = new URLSearchParams();
  if (branchId && branchId !== 'all' && branchId !== 'ALL') params.set('branchId', branchId);
  return fetchAllSecurityPages<unknown>(ADMIN_SETTINGS_SECURITY_API.FRAUD_ALERTS, params);
}

export async function fetchAdminSecuritySessions(): Promise<ApiResponse<AdminSecuritySessionRecord[]>> {
  return fetchAllSecurityPages<AdminSecuritySessionRecord>(ADMIN_SETTINGS_SECURITY_API.SESSIONS, new URLSearchParams());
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
  return fetchAllSecurityPages<AdminSecurityFailedLoginRecord>(ADMIN_SETTINGS_SECURITY_API.FAILED_LOGINS, new URLSearchParams());
}

export async function fetchAdminSecurityManagedUsers(): Promise<ApiResponse<AdminSecurityManagedUserRecord[]>> {
  return fetchAllSecurityPages<AdminSecurityManagedUserRecord>(ADMIN_SETTINGS_SECURITY_API.USERS, new URLSearchParams());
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
  const params = new URLSearchParams();
  if (category !== 'all') params.set('category', category);
  return fetchAllSecurityPages<AdminSecurityEvent>(ADMIN_SETTINGS_SECURITY_API.EVENTS, params);
}
