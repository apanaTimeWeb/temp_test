import { ADMIN_LOCKERS_URLS } from "@/app/frontend_admin/admin_seats_shifts_lockers/lockers_matrix/config/admin_lockers_matrix.url_config";
import { AdminLockersLockerListSchema } from "@/app/frontend_admin/admin_seats_shifts_lockers/lockers_matrix/schemas/AdminLockersMatrixApiSchema";
import { apiFetch, createIdempotencyKey } from "@/app/frontend_admin/lib/api";
import { parseApiResponseData } from "@/lib/apiSchema";

function normalizeLockersEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (!Array.isArray(env.data)) return rawPayload;
  return {
    ...env,
    data: env.data.map((item) => {
      if (!item || typeof item !== 'object') return item;
      const r = item as Record<string, unknown>;
      return {
        ...r,
        lockerNumber: r.lockerNumber ?? r.lockerCode ?? '',
        isActive: typeof r.isActive === 'boolean' ? r.isActive : r.status !== 'MAINTENANCE',
      };
    }),
  };
}

export async function fetchAdminLockersLockers() {
  const payload = await apiFetch<unknown>(ADMIN_LOCKERS_URLS.LOCKERS);
  return parseApiResponseData(normalizeLockersEnvelope(payload), AdminLockersLockerListSchema);
}

export async function updateAdminLockerMatrix(
  lockerId: string,
  patch: {
    status?: string;
    allottedMemberId?: string;
    allottedByManager?: string;
    allottedDate?: string;
    expiryDate?: string;
  },
) {
  return apiFetch<unknown>(`${ADMIN_LOCKERS_URLS.LOCKERS}/${encodeURIComponent(lockerId)}`, {
    method: 'PATCH',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(patch),
  });
}
