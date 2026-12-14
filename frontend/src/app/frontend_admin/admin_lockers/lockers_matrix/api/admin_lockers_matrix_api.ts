import { ADMIN_LOCKERS_URLS } from '@/app/frontend_admin/admin_lockers/lockers_matrix/config/admin_lockers_matrix.url_config';
import { AdminLockersLockerListSchema } from '@/app/frontend_admin/admin_lockers/lockers_matrix/schemas/AdminLockersMatrixApiSchema';
import { apiFetch } from '@/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';

function normalizeLockersEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (env.success === false) {
    const msg = typeof env.message === 'string' && env.message.trim().length > 0 ? env.message : 'Failed to load lockers.';
    throw new Error(msg);
  }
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

export async function fetchAdminLockersLockers(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const payload = await apiFetch<unknown>(`${ADMIN_LOCKERS_URLS.LOCKERS}${qs}`);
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
  idempotencyKey: string,
) {
  const res = await apiFetch<{ success?: boolean; message?: string }>(ADMIN_LOCKERS_URLS.LOCKER_BY_ID(lockerId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(patch),
  });
  if (!res.success) {
    throw new Error(res.message && res.message.trim().length > 0 ? res.message : 'Failed to update locker status');
  }
  return res;
}
