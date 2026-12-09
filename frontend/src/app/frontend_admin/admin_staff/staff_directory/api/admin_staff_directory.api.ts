import { ADMIN_STAFF_DIRECTORY_API } from '@/app/frontend_admin/admin_staff/staff_directory/config/admin_staff_directory.url_config';
import type { AdminStaffDirectoryManager } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import { AdminStaffDirectoryApiResponseSchema } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import { apiFetch } from '@/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';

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
        branch: rec.branch ?? rec.branchName ?? 'Main Branch',
        status: STAFF_DIRECTORY_STATUS_MAP[rawStatus] ?? rec.status,
        lastActive: rec.lastActive ?? rec.lastActiveAt ?? 'N/A',
      };
    }),
  };
}

/** Typed feature-owned transport boundary. Exact backend fields are constrained by the current supplied frontend scope. */
export async function fetchAdminStaffDirectory(): Promise<AdminStaffDirectoryManager[]> {
  const rawPayload = await apiFetch<unknown>(ADMIN_STAFF_DIRECTORY_API.LIST);
  const payload = parseApiResponseData(normalizeStaffDirectoryEnvelope(rawPayload), AdminStaffDirectoryApiResponseSchema);
  return payload.map((manager) => ({ ...manager, id: String(manager.id) }));
}

// Feature-scoped TanStack Query cache keys belong to this entity-family API contract.
/** Feature-scoped TanStack Query keys for admin_staff_directory. Keep server-state cache ownership inside this feature. */

