// RESPONSIBILITY: Typed API client adapter for admin_seats_matrix backed by central apiFetch and Zod validation.

import { ADMIN_SEATS_MATRIX_API } from '@/app/frontend_admin/admin_seats/seats_matrix/config/admin_seats_matrix.url_config';
import { AdminSeatMatrixSeatListSchema } from '@/app/frontend_admin/admin_seats/seats_matrix/schemas/AdminSeatsMatrixApiSchema';
import { apiFetch } from '@/app/frontend_admin/lib/api';
import { ApiResponseError, parseApiResponseData } from '@/lib/apiSchema';
import { z } from 'zod';

interface ApiEnvelopeMeta {
  success?: boolean;
  message?: string;
  errorCode?: string;
  statusCode?: number;
  requestId?: string;
}

function toApiError(res: unknown, fallbackMessage: string): ApiResponseError {
  if (res && typeof res === 'object') {
    const meta = res as ApiEnvelopeMeta;
    return new ApiResponseError(meta.message || fallbackMessage, {
      errorCode: meta.errorCode,
      statusCode: meta.statusCode,
      requestId: meta.requestId,
    });
  }
  return new ApiResponseError(fallbackMessage);
}

function assertSuccess<T>(res: T, fallbackMessage: string): T {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: boolean }).success === false) {
    throw toApiError(res, fallbackMessage);
  }
  return res;
}

function normalizeSeatMatrixEnvelope(rawPayload: unknown): unknown {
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
        seatNumber: r.seatNumber ?? r.seatCode ?? '',
        isActive:
          typeof r.isActive === 'boolean'
            ? r.isActive
            : r.hardwareStatus !== 'MAINTENANCE' && r.hardwareStatus !== 'BROKEN',
        status: r.status ?? r.occupancyStatus ?? undefined,
        student: r.student ?? r.studentName ?? undefined,
        smartId: r.smartId ?? r.memberCode ?? undefined,
        phone: r.phone ?? undefined,
        shift: r.shift ?? r.shiftName ?? undefined,
        plan: r.plan ?? r.planName ?? undefined,
        locker: r.locker ?? r.lockerCode ?? undefined,
        validFrom: r.validFrom ?? undefined,
        expiry: r.expiry ?? r.expiryDate ?? undefined,
        shiftAllocations: r.shiftAllocations ?? undefined,
      };
    }),
  };
}

const AdminSeatMatrixOptionsSchema = z.object({
  shifts: z.array(z.object({ id: z.string(), name: z.string(), startTime: z.string(), endTime: z.string() })).default([]),
  plans: z.array(z.object({ id: z.string(), name: z.string(), durationDays: z.number() })).default([]),
  lockers: z.array(z.object({ id: z.string(), lockerCode: z.string() })).default([]),
});

export interface AdminSeatMatrixOptionsResponse {
  shifts: Array<{ id: string; name: string; startTime: string; endTime: string }>;
  plans: Array<{ id: string; name: string; durationDays: number }>;
  lockers: Array<{ id: string; lockerCode: string }>;
}

export async function fetchAdminSeatMatrixSeatMatrix(branchId?: string) {
  const baseParams = new URLSearchParams({ limit: '100' });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    baseParams.set('branchId', branchId);
  }
  const combined: z.output<typeof AdminSeatMatrixSeatListSchema> = [];
  let page = 1;
  let totalPages = 1;
  do {
    const params = new URLSearchParams(baseParams);
    params.set('page', String(page));
    const payload = await apiFetch<unknown>(`${ADMIN_SEATS_MATRIX_API.LIST}?${params.toString()}`);
    assertSuccess(payload, 'Failed to load seat matrix');
    const parsedPage = parseApiResponseData<z.output<typeof AdminSeatMatrixSeatListSchema>>(
      normalizeSeatMatrixEnvelope(payload),
      AdminSeatMatrixSeatListSchema as z.ZodType<z.output<typeof AdminSeatMatrixSeatListSchema>>,
    );
    combined.push(...parsedPage);
    const metaTotal =
      payload && typeof payload === 'object' && 'meta' in payload
        ? (payload as { meta?: { totalPages?: number } }).meta?.totalPages
        : undefined;
    totalPages = typeof metaTotal === 'number' && metaTotal > 0 ? metaTotal : 1;
    page += 1;
  } while (page <= totalPages && page <= 100);
  return combined;
}

export async function fetchAdminSeatMatrixOptions(branchId?: string): Promise<AdminSeatMatrixOptionsResponse> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<{ data?: AdminSeatMatrixOptionsResponse } & ApiEnvelopeMeta>(
    `${ADMIN_SEATS_MATRIX_API.OPTIONS}${qs}`,
  );
  assertSuccess(res, 'Failed to load seat matrix options');
  if (!res?.success || !res.data) {
    return { shifts: [], plans: [], lockers: [] };
  }
  const parsed = AdminSeatMatrixOptionsSchema.safeParse(res.data);
  if (!parsed.success) {
    throw new ApiResponseError('Malformed seat matrix options response');
  }
  return parsed.data;
}

export async function updateAdminSeatMatrixStatus(seatId: string, status: string, idempotencyKey: string) {
  const res = await apiFetch<{ success?: boolean; message?: string } & ApiEnvelopeMeta>(
    ADMIN_SEATS_MATRIX_API.SEAT_STATUS(seatId),
    { method: 'PATCH', idempotencyKey, body: JSON.stringify({ status }) },
  );
  return assertSuccess(res, 'Failed to update seat status');
}

export async function allocateAdminMatrixSeat(
  seatId: string,
  body: {
    studentName: string;
    smartId?: string;
    phone?: string;
    shiftId?: string;
    shiftName?: string;
    planId?: string;
    planName?: string;
    lockerCode?: string;
    expiryDate?: string;
  },
  idempotencyKey: string,
) {
  const res = await apiFetch<{ success?: boolean; message?: string } & ApiEnvelopeMeta>(
    ADMIN_SEATS_MATRIX_API.SEAT_ALLOCATE(seatId),
    { method: 'POST', idempotencyKey, body: JSON.stringify(body) },
  );
  return assertSuccess(res, 'Failed to allocate seat');
}

export async function vacateAdminMatrixSeat(seatId: string, idempotencyKey: string) {
  const res = await apiFetch<{ success?: boolean; message?: string } & ApiEnvelopeMeta>(
    ADMIN_SEATS_MATRIX_API.SEAT_VACATE(seatId),
    { method: 'POST', idempotencyKey },
  );
  return assertSuccess(res, 'Failed to vacate seat');
}

export async function updateAdminMatrixSeatShift(
  seatId: string,
  body: { shiftId?: string; shiftName: string },
  idempotencyKey: string,
) {
  const res = await apiFetch<{ success?: boolean; message?: string } & ApiEnvelopeMeta>(
    ADMIN_SEATS_MATRIX_API.SEAT_SHIFT(seatId),
    { method: 'PATCH', idempotencyKey, body: JSON.stringify(body) },
  );
  return assertSuccess(res, 'Failed to update seat shift');
}

export async function createAdminMatrixSeat(
  body: {
    branchId: string;
    seatCode: string;
    zoneLabel?: string;
    status?: 'FREE' | 'MAINTENANCE' | 'BROKEN';
  },
  idempotencyKey: string,
) {
  const res = await apiFetch<{ success?: boolean; message?: string } & ApiEnvelopeMeta>(
    ADMIN_SEATS_MATRIX_API.SEATS,
    { method: 'POST', idempotencyKey, body: JSON.stringify(body) },
  );
  return assertSuccess(res, 'Failed to create seat');
}

export async function bulkCreateAdminMatrixSeats(
  payload: {
    branchId: string;
    prefix?: string;
    startNumber: number;
    endNumber: number;
    padWidth?: number;
    status?: 'FREE' | 'MAINTENANCE';
    zoneLabel?: string;
  },
  idempotencyKey: string,
): Promise<{ totalCreated: number; createdCodes: string[]; skippedCodes: string[] }> {
  const res = await apiFetch<
    { data?: { totalCreated?: number; createdCodes?: string[]; skippedCodes?: string[] } } & ApiEnvelopeMeta
  >(`${ADMIN_SEATS_MATRIX_API.SEATS}/bulk-create`, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  assertSuccess(res, 'Failed to bulk generate seats');
  const data = (res?.data ?? {}) as { totalCreated?: number; createdCodes?: string[]; skippedCodes?: string[] };
  return {
    totalCreated: Number(data.totalCreated ?? 0),
    createdCodes: Array.isArray(data.createdCodes) ? data.createdCodes : [],
    skippedCodes: Array.isArray(data.skippedCodes) ? data.skippedCodes : [],
  };
}

export async function bulkDeleteAdminMatrixSeats(
  payload: {
    branchId: string;
    prefix?: string;
    startNumber: number;
    endNumber: number;
    padWidth?: number;
  },
  idempotencyKey: string,
): Promise<{ totalDeleted: number; deletedCodes: string[]; skippedCodes: string[] }> {
  const res = await apiFetch<
    { data?: { totalDeleted?: number; deletedCodes?: string[]; skippedCodes?: string[] } } & ApiEnvelopeMeta
  >(ADMIN_SEATS_MATRIX_API.BULK_DELETE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  assertSuccess(res, 'Failed to bulk delete seats');
  const data = (res?.data ?? {}) as { totalDeleted?: number; deletedCodes?: string[]; skippedCodes?: string[] };
  return {
    totalDeleted: Number(data.totalDeleted ?? 0),
    deletedCodes: Array.isArray(data.deletedCodes) ? data.deletedCodes : [],
    skippedCodes: Array.isArray(data.skippedCodes) ? data.skippedCodes : [],
  };
}
