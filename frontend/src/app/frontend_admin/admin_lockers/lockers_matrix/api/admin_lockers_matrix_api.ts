import { ADMIN_LOCKERS_MATRIX_API } from '@/app/frontend_admin/admin_lockers/lockers_matrix/config/admin_lockers_matrix.url_config';
import {
  AdminLockersLockerListSchema,
  AdminLockersMemberPreviewListSchema,
  AdminLockersPolicySchema,
  type AdminLockersMemberPreviewItem,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/schemas/AdminLockersMatrixApiSchema';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, parseApiResponseData } from '@/lib/apiSchema';

function throwLockerApiError(
  res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string },
  fallback: string,
): never {
  throw new ApiResponseError(res.message && res.message.trim().length > 0 ? res.message : fallback, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
  });
}

function normalizeLockersEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (env.success === false) {
    const msg = typeof env.message === 'string' && env.message.trim().length > 0 ? env.message : 'Failed to load lockers.';
    throw new ApiResponseError(msg, {
      errorCode: typeof env.errorCode === 'string' ? env.errorCode : undefined,
      statusCode: typeof env.statusCode === 'number' ? env.statusCode : undefined,
      requestId: typeof env.requestId === 'string' ? env.requestId : undefined,
    });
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
  const qs = new URLSearchParams({ limit: '100', page: '1' });
  if (branchId && branchId.toUpperCase() !== 'ALL') {
    qs.set('branchId', branchId);
  }
  const firstPayload = await apiFetch<unknown>(`${ADMIN_LOCKERS_MATRIX_API.LIST}?${qs.toString()}`);
  const firstItems = parseApiResponseData(normalizeLockersEnvelope(firstPayload), AdminLockersLockerListSchema);
  const meta = (firstPayload as { meta?: { totalPages?: number } } | null)?.meta;
  const totalPages = Math.min(Number(meta?.totalPages ?? 1) || 1, 20);
  if (totalPages <= 1) return firstItems;

  const extraPages = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) => {
      const pageQs = new URLSearchParams(qs);
      pageQs.set('page', String(i + 2));
      return apiFetch<unknown>(`${ADMIN_LOCKERS_MATRIX_API.LIST}?${pageQs.toString()}`)
        .then((p) => parseApiResponseData(normalizeLockersEnvelope(p), AdminLockersLockerListSchema));
    }),
  );
  return [...firstItems, ...extraPages.flat()];
}

export async function createAdminLockerMatrix(
  payload: { branchId: string; lockerCode: string },
  idempotencyKey: string,
) {
  const res = await apiFetch<{ success?: boolean; message?: string; data?: unknown }>(ADMIN_LOCKERS_MATRIX_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throwLockerApiError(res, 'Failed to create locker');
  }
  return res;
}

export async function bulkGenerateAdminLockersMatrix(
  payload: { branchId: string; prefix?: string; startNumber: number; endNumber: number; padWidth?: number; monthlyRentMinor?: number },
  idempotencyKey: string,
): Promise<{ totalCreated: number; skippedCodes: string[] }> {
  const res = await apiFetch<{ totalCreated?: number; skippedCodes?: string[] }>(ADMIN_LOCKERS_MATRIX_API.BULK, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throwLockerApiError(res, 'Failed to bulk generate lockers');
  }
  const data = (res.data ?? {}) as { totalCreated?: number; skippedCodes?: string[] };
  return {
    totalCreated: Number(data.totalCreated ?? 0),
    skippedCodes: Array.isArray(data.skippedCodes) ? data.skippedCodes : [],
  };
}

export async function bulkDeleteAdminLockersMatrix(
  payload: { branchId: string; prefix?: string; startNumber: number; endNumber: number; padWidth?: number },
  idempotencyKey: string,
): Promise<{ totalDeleted: number; deletedCodes: string[]; skippedCodes: string[] }> {
  const res = await apiFetch<{ totalDeleted?: number; deletedCodes?: string[]; skippedCodes?: string[] }>(
    ADMIN_LOCKERS_MATRIX_API.BULK_DELETE,
    {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(payload),
    },
  );
  if (!res.success) {
    throwLockerApiError(res, 'Failed to bulk delete lockers');
  }
  const data = (res.data ?? {}) as { totalDeleted?: number; deletedCodes?: string[]; skippedCodes?: string[] };
  return {
    totalDeleted: Number(data.totalDeleted ?? 0),
    deletedCodes: Array.isArray(data.deletedCodes) ? data.deletedCodes : [],
    skippedCodes: Array.isArray(data.skippedCodes) ? data.skippedCodes : [],
  };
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
  const res = await apiFetch<{ success?: boolean; message?: string }>(ADMIN_LOCKERS_MATRIX_API.BY_ID(lockerId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(patch),
  });
  if (!res.success) {
    throwLockerApiError(res, 'Failed to update locker status');
  }
  return res;
}

export async function deleteAdminLockerMatrix(lockerId: string, idempotencyKey: string) {
  const res = await apiFetch<{ success?: boolean; message?: string; data?: { id: string } }>(
    ADMIN_LOCKERS_MATRIX_API.BY_ID(lockerId),
    { method: 'DELETE', idempotencyKey },
  );
  if (!res.success) {
    throwLockerApiError(res, 'Failed to delete locker');
  }
  return res;
}

export async function fetchAdminLockerPolicy(branchId?: string) {
  const qs = branchId && branchId.toUpperCase() !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const payload = await apiFetch<unknown>(`${ADMIN_LOCKERS_MATRIX_API.POLICY}${qs}`);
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
  const res = await apiFetch<unknown>(ADMIN_LOCKERS_MATRIX_API.POLICY, {
    method: 'PUT',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  return parseApiResponseData(res, AdminLockersPolicySchema);
}

export async function fetchAdminLockerMemberPreview(
  branchId: string | undefined,
  query: string,
): Promise<AdminLockersMemberPreviewItem[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const qs = new URLSearchParams({ q: trimmed });
  if (branchId && branchId.toUpperCase() !== 'ALL') qs.set('branchId', branchId);
  const payload = await apiFetch<unknown>(`${ADMIN_LOCKERS_MATRIX_API.MEMBER_PREVIEW}?${qs.toString()}`);
  return parseApiResponseData(payload, AdminLockersMemberPreviewListSchema);
}
