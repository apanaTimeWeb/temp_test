import { ADMIN_LOCKERS_URLS } from '@/app/frontend_admin/admin_lockers/lockers_matrix/config/admin_lockers_matrix.url_config';
import {
  AdminLockersLockerListSchema,
  AdminLockersPolicySchema,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/schemas/AdminLockersMatrixApiSchema';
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
  const qs = new URLSearchParams({ limit: '100' });
  if (branchId && branchId.toUpperCase() !== 'ALL') {
    qs.set('branchId', branchId);
  }
  const payload = await apiFetch<unknown>(`${ADMIN_LOCKERS_URLS.LOCKERS}?${qs.toString()}`);
  return parseApiResponseData(normalizeLockersEnvelope(payload), AdminLockersLockerListSchema);
}

export async function createAdminLockerMatrix(
  payload: { branchId: string; lockerCode: string },
  idempotencyKey: string,
) {
  const res = await apiFetch<{ success?: boolean; message?: string; data?: unknown }>(ADMIN_LOCKERS_URLS.LOCKERS, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throw new Error(res.message && res.message.trim().length > 0 ? res.message : 'Failed to create locker');
  }
  return res;
}

export async function updateAdminLockerMatrix(
  lockerId: string,
  patch: {
    status?: string;
    allottedMemberId?: string;
    studentName?: string;
    smartId?: string;
    allottedByManager?: string;
    allottedDate?: string;
    expiryDate?: string;
    keyNumber?: string;
    seatNumber?: string;
    lostKeyReported?: boolean;
    lostKeyFineMinor?: number;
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

export async function fetchAdminLockerPolicy(branchId?: string) {
  const qs = branchId && branchId.toUpperCase() !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const payload = await apiFetch<unknown>(`${ADMIN_LOCKERS_URLS.POLICY}${qs}`);
  return parseApiResponseData(payload, AdminLockersPolicySchema);
}

export async function saveAdminLockerPolicy(
  payload: {
    branchId?: string;
    monthlyRentMinor: number;
    securityDepositMinor: number;
    lostKeyFeeMinor: number;
    lateFeePerDayMinor: number;
    currency?: string;
  },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(ADMIN_LOCKERS_URLS.POLICY, {
    method: 'PUT',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  return parseApiResponseData(res, AdminLockersPolicySchema);
}
