import { ADMIN_SEAT_MATRIX_URLS } from "@/app/frontend_admin/admin_seats/seats_matrix/config/admin_seats_matrix.url_config";
import { AdminSeatMatrixSeatListSchema } from "@/app/frontend_admin/admin_seats/seats_matrix/schemas/AdminSeatsMatrixApiSchema";
import { apiFetch } from "@/app/frontend_admin/lib/api";
import { parseApiResponseData } from "@/lib/apiSchema";
import type { z } from "zod";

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
      };
    }),
  };
}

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
    const payload = await apiFetch<unknown>(`${ADMIN_SEAT_MATRIX_URLS.SEAT_MATRIX}?${params.toString()}`);
    const parsedPage = parseApiResponseData<z.output<typeof AdminSeatMatrixSeatListSchema>>(
      normalizeSeatMatrixEnvelope(payload),
      AdminSeatMatrixSeatListSchema as z.ZodType<z.output<typeof AdminSeatMatrixSeatListSchema>>,
    );
    combined.push(...parsedPage);
    const metaTotal =
      payload && typeof payload === 'object' && 'meta' in payload && (payload as { meta?: { totalPages?: number } }).meta?.totalPages;
    totalPages = typeof metaTotal === 'number' && metaTotal > 0 ? metaTotal : 1;
    page += 1;
  } while (page <= totalPages && page <= 20);
  return combined;
}

export async function fetchAdminSeatMatrixOptions(branchId?: string): Promise<AdminSeatMatrixOptionsResponse> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<{ success?: boolean; data?: AdminSeatMatrixOptionsResponse }>(
    `${ADMIN_SEAT_MATRIX_URLS.OPTIONS}${qs}`,
  );
  if (!res?.success || !res.data) {
    return { shifts: [], plans: [], lockers: [] };
  }
  return res.data;
}

export async function updateAdminSeatMatrixStatus(seatId: string, status: string, idempotencyKey: string) {
  const res = await apiFetch<{ success?: boolean; message?: string }>(ADMIN_SEAT_MATRIX_URLS.SEAT_STATUS(seatId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status }),
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw new Error(res.message || 'Failed to update seat status');
  }
  return res;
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
  const res = await apiFetch<{ success?: boolean; message?: string }>(ADMIN_SEAT_MATRIX_URLS.SEAT_ALLOCATE(seatId), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw new Error(res.message || 'Failed to allocate seat');
  }
  return res;
}

export async function vacateAdminMatrixSeat(seatId: string, idempotencyKey: string) {
  const res = await apiFetch<{ success?: boolean; message?: string }>(ADMIN_SEAT_MATRIX_URLS.SEAT_VACATE(seatId), {
    method: 'POST',
    idempotencyKey,
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw new Error(res.message || 'Failed to vacate seat');
  }
  return res;
}

export async function updateAdminMatrixSeatShift(
  seatId: string,
  body: { shiftId?: string; shiftName: string },
  idempotencyKey: string,
) {
  const res = await apiFetch<{ success?: boolean; message?: string }>(ADMIN_SEAT_MATRIX_URLS.SEAT_SHIFT(seatId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw new Error(res.message || 'Failed to update seat shift');
  }
  return res;
}

export async function createAdminMatrixSeat(
  body: {
    branchId: string;
    seatCode: string;
    zoneLabel?: string;
    status?: 'FREE' | 'MAINTENANCE' | 'BROKEN';
  },
  idempotencyKey: string
) {
  const res = await apiFetch<{ success?: boolean; message?: string }>(ADMIN_SEAT_MATRIX_URLS.SEATS, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw new Error(res.message || 'Failed to create seat');
  }
  return res;
}

