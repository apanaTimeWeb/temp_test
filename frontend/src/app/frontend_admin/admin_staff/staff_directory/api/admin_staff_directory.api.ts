import { ADMIN_STAFF_DIRECTORY_API } from '@/app/frontend_admin/admin_staff/staff_directory/config/admin_staff_directory.url_config';
import type { AdminStaffDirectoryManager } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import { AdminStaffDirectoryApiResponseSchema } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import type {
  AdminStaffActivityRecord,
  AdminStaffLoginHistoryRecord,
  AdminStaffSessionRecord,
} from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { toStaffDirectoryApiError } from '@/app/frontend_admin/admin_staff/staff_directory/utils/resolveAdminStaffDirectoryErrorMessage';
import { apiFetch } from '@/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';

const STAFF_DIRECTORY_STATUS_MAP: Record<string, 'Active' | 'Suspended' | 'Deactivated'> = {
  ACTIVE: 'Active',
  Active: 'Active',
  SUSPENDED: 'Suspended',
  Suspended: 'Suspended',
  DEACTIVATED: 'Deactivated',
  Deactivated: 'Deactivated',
};

function normalizeStaffDirectoryEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const envelope = rawPayload as Record<string, unknown>;
  if (!Array.isArray(envelope.data)) return rawPayload;
  return {
    ...envelope,
    data: envelope.data.map((item) => {
      if (!item || typeof item !== 'object') return item;
      const rec = item as Record<string, unknown>;
      const rawStatus = typeof rec.status === 'string' ? rec.status : '';
      return {
        ...rec,
        ...(typeof rec.branchId === 'string' && rec.branchId.trim() ? { branchId: rec.branchId } : {}),
        ...(typeof (rec.role ?? rec.roleLabel) === 'string' ? { role: String(rec.role ?? rec.roleLabel) } : {}),
        branch: displayValue(rec.branch ?? rec.branchName),
        status: STAFF_DIRECTORY_STATUS_MAP[rawStatus] ?? rec.status,
        lastActive: displayValue(rec.lastActive ?? rec.lastActiveAt),
      };
    }),
  };
}

/** Typed feature-owned transport boundary. Exact backend fields are constrained by the current supplied frontend scope. */
export async function fetchAdminStaffDirectory(branchId?: string): Promise<AdminStaffDirectoryManager[]> {
  const qs = new URLSearchParams({ page: '1', limit: '100' });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    qs.set('branchId', branchId);
  }
  const rawPayload = await apiFetch<unknown>(`${ADMIN_STAFF_DIRECTORY_API.LIST}?${qs.toString()}`);
  const payload = parseApiResponseData(normalizeStaffDirectoryEnvelope(rawPayload), AdminStaffDirectoryApiResponseSchema);
  return payload.map((manager) => ({ ...manager, id: String(manager.id) }));
}

export async function createAdminStaffMember(
  payload: {
    branchId: string;
    name: string;
    username: string;
    email: string;
    phone: string;
    password?: string;
    status?: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  },
  idempotencyKey: string,
): Promise<AdminStaffDirectoryManager> {
  const rawPayload = await apiFetch<{ success?: boolean; data?: unknown; message?: string; errorCode?: string; statusCode?: number; requestId?: string }>(ADMIN_STAFF_DIRECTORY_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (rawPayload && typeof rawPayload === 'object' && 'success' in rawPayload && rawPayload.success === false) {
    throw toStaffDirectoryApiError(rawPayload, 'Failed to create staff member');
  }
  const data = rawPayload && typeof rawPayload === 'object' && 'data' in rawPayload ? rawPayload.data : rawPayload;
  const r = (data ?? {}) as Record<string, unknown>;
  const rawStatus = typeof r.status === 'string' ? r.status : 'ACTIVE';
  return {
    id: String(r.id ?? ''),
    ...(typeof r.branchId === 'string' && r.branchId.trim() ? { branchId: r.branchId } : { branchId: payload.branchId }),
    name: String(r.name ?? payload.name),
    username: String(r.username ?? payload.username),
    email: String(r.email ?? payload.email),
    phone: String(r.phone ?? payload.phone),
    branch: displayValue(r.branchName ?? r.branch),
    ...(typeof (r.roleLabel ?? r.role) === 'string' ? { role: String(r.roleLabel ?? r.role) } : {}),
    status: STAFF_DIRECTORY_STATUS_MAP[rawStatus] ?? 'Active',
    lastActive: displayValue(r.lastActiveAt ?? r.lastActive),
  };
}

export async function updateAdminStaffMember(
  id: string,
  payload: { status?: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'; name?: string; phone?: string },
  idempotencyKey: string,
): Promise<void> {
  const rawPayload = await apiFetch<{ success?: boolean; message?: string; errorCode?: string; statusCode?: number; requestId?: string }>(ADMIN_STAFF_DIRECTORY_API.DETAIL(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (rawPayload && typeof rawPayload === 'object' && 'success' in rawPayload && rawPayload.success === false) {
    throw toStaffDirectoryApiError(rawPayload, 'Failed to update staff member');
  }
}

export interface AdminStaffResetPasswordPayload {
  mode: 'auto' | 'manual';
  password?: string;
  requirePasswordChange: boolean;
}

export interface AdminStaffResetPasswordResult {
  staffId: string;
  name: string;
  username: string;
  email: string;
  temporaryPassword: string;
  mustChangePassword: boolean;
}

export async function resetAdminStaffPassword(
  id: string,
  payload: AdminStaffResetPasswordPayload,
  idempotencyKey: string,
): Promise<AdminStaffResetPasswordResult> {
  const rawPayload = await apiFetch<{ success?: boolean; data?: unknown; message?: string; errorCode?: string; statusCode?: number; requestId?: string }>(
    ADMIN_STAFF_DIRECTORY_API.RESET_PASSWORD(id),
    {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(payload),
    },
  );
  if (rawPayload && typeof rawPayload === 'object' && 'success' in rawPayload && rawPayload.success === false) {
    throw toStaffDirectoryApiError(rawPayload, 'Failed to reset staff password');
  }
  const data = rawPayload && typeof rawPayload === 'object' && 'data' in rawPayload ? rawPayload.data : rawPayload;
  const r = (data ?? {}) as Record<string, unknown>;
  return {
    staffId: String(r.staffId ?? id),
    name: String(r.name ?? ''),
    username: String(r.username ?? ''),
    email: String(r.email ?? ''),
    temporaryPassword: String(r.temporaryPassword ?? ''),
    mustChangePassword: Boolean(r.mustChangePassword ?? payload.requirePasswordChange),
  };
}

export async function deleteAdminStaffMember(id: string, idempotencyKey: string): Promise<void> {
  const rawPayload = await apiFetch<{ success?: boolean; message?: string; errorCode?: string; statusCode?: number; requestId?: string }>(ADMIN_STAFF_DIRECTORY_API.DETAIL(id), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (rawPayload && typeof rawPayload === 'object' && 'success' in rawPayload && rawPayload.success === false) {
    throw toStaffDirectoryApiError(rawPayload, 'Failed to remove staff member');
  }
}

function buildAuditQueryString(branchId?: string, staffId?: string): string {
  const qs = new URLSearchParams({ page: '1', limit: '100' });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') qs.set('branchId', branchId);
  if (staffId) qs.set('staffId', staffId);
  return `?${qs.toString()}`;
}

function unwrapAuditArray<T>(rawPayload: unknown, fallbackError: string): T[] {
  if (!rawPayload || typeof rawPayload !== 'object') return [];
  const env = rawPayload as { success?: boolean; data?: unknown; message?: string; errorCode?: string; statusCode?: number; requestId?: string };
  if (env.success === false) throw toStaffDirectoryApiError(env, fallbackError);
  return Array.isArray(env.data) ? (env.data as T[]) : [];
}

export async function fetchAdminStaffSessions(branchId?: string, staffId?: string): Promise<AdminStaffSessionRecord[]> {
  const raw = await apiFetch<unknown>(`${ADMIN_STAFF_DIRECTORY_API.SESSIONS}${buildAuditQueryString(branchId, staffId)}`);
  return unwrapAuditArray<AdminStaffSessionRecord>(raw, 'Failed to load active staff sessions');
}

export async function revokeAdminStaffSession(sessionId: string, idempotencyKey: string): Promise<void> {
  const raw = await apiFetch<{ success?: boolean; message?: string; errorCode?: string; statusCode?: number; requestId?: string }>(ADMIN_STAFF_DIRECTORY_API.REVOKE_SESSION(sessionId), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (raw && typeof raw === 'object' && raw.success === false) {
    throw toStaffDirectoryApiError(raw, 'Failed to revoke session');
  }
}

export async function fetchAdminStaffLoginHistory(branchId?: string, staffId?: string): Promise<AdminStaffLoginHistoryRecord[]> {
  const raw = await apiFetch<unknown>(`${ADMIN_STAFF_DIRECTORY_API.HISTORY}${buildAuditQueryString(branchId, staffId)}`);
  return unwrapAuditArray<AdminStaffLoginHistoryRecord>(raw, 'Failed to load login history');
}

export async function fetchAdminStaffActivity(branchId?: string, staffId?: string): Promise<AdminStaffActivityRecord[]> {
  const raw = await apiFetch<unknown>(`${ADMIN_STAFF_DIRECTORY_API.ACTIVITY}${buildAuditQueryString(branchId, staffId)}`);
  return unwrapAuditArray<AdminStaffActivityRecord>(raw, 'Failed to load staff activity');
}

