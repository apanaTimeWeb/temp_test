import { ADMIN_SEAT_MATRIX_URLS } from "@/app/frontend_admin/admin_seats/seats_matrix/config/admin_seats_matrix.url_config";
import { AdminSeatMatrixSeatListSchema } from "@/app/frontend_admin/admin_seats/seats_matrix/schemas/AdminSeatsMatrixApiSchema";
import { apiFetch } from "@/app/frontend_admin/lib/api";
import { parseApiResponseData } from "@/lib/apiSchema";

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
        shift: r.shift ?? r.shiftName ?? undefined,
        expiry: r.expiry ?? r.expiryDate ?? undefined,
      };
    }),
  };
}

export async function fetchAdminSeatMatrixSeatMatrix(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const payload = await apiFetch<unknown>(`${ADMIN_SEAT_MATRIX_URLS.SEAT_MATRIX}${qs}`);
  return parseApiResponseData(normalizeSeatMatrixEnvelope(payload), AdminSeatMatrixSeatListSchema);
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

export async function createAdminMatrixSeat(
  body: {
    branchId: string;
    seatCode: string;
    zoneLabel?: string;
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

