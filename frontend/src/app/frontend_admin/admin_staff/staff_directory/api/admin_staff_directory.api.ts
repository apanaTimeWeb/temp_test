import { ADMIN_STAFF_DIRECTORY_API } from '@/app/frontend_admin/admin_staff/staff_directory/config/admin_staff_directory.url_config';
import type { AdminStaffDirectoryManager } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import { AdminStaffDirectoryApiResponseSchema } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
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
        branch: displayValue(rec.branch ?? rec.branchName),
        status: STAFF_DIRECTORY_STATUS_MAP[rawStatus] ?? rec.status,
        lastActive: displayValue(rec.lastActive ?? rec.lastActiveAt),
      };
    }),
  };
}

/** Typed feature-owned transport boundary. Exact backend fields are constrained by the current supplied frontend scope. */
export async function fetchAdminStaffDirectory(branchId?: string): Promise<AdminStaffDirectoryManager[]> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const rawPayload = await apiFetch<unknown>(`${ADMIN_STAFF_DIRECTORY_API.LIST}${qs}`);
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
  const rawPayload = await apiFetch<{ success?: boolean; data?: unknown; message?: string }>(ADMIN_STAFF_DIRECTORY_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (rawPayload && typeof rawPayload === 'object' && 'success' in rawPayload && rawPayload.success === false) {
    throw new Error(rawPayload.message || 'Failed to create staff member');
  }
  const data = rawPayload && typeof rawPayload === 'object' && 'data' in rawPayload ? rawPayload.data : rawPayload;
  const r = (data ?? {}) as Record<string, unknown>;
  const rawStatus = typeof r.status === 'string' ? r.status : 'ACTIVE';
  return {
    id: String(r.id ?? ''),
    name: String(r.name ?? payload.name),
    username: String(r.username ?? payload.username),
    email: String(r.email ?? payload.email),
    phone: String(r.phone ?? payload.phone),
    branch: displayValue(r.branchName ?? r.branch),
    status: STAFF_DIRECTORY_STATUS_MAP[rawStatus] ?? 'Active',
    lastActive: displayValue(r.lastActiveAt ?? r.lastActive),
  };
}

export async function updateAdminStaffMember(
  id: string,
  payload: { status?: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'; name?: string; phone?: string },
  idempotencyKey: string,
): Promise<void> {
  const rawPayload = await apiFetch<{ success?: boolean; message?: string }>(ADMIN_STAFF_DIRECTORY_API.DETAIL(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (rawPayload && typeof rawPayload === 'object' && 'success' in rawPayload && rawPayload.success === false) {
    throw new Error(rawPayload.message || 'Failed to update staff member');
  }
}

// Feature-scoped TanStack Query cache keys belong to this entity-family API contract.
/** Feature-scoped TanStack Query keys for admin_staff_directory. Keep server-state cache ownership inside this feature. */

