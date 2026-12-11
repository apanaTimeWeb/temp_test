import { ADMIN_SEAT_MATRIX_URLS } from "@/app/frontend_admin/admin_seats_shifts_lockers/seats_matrix/config/admin_seats_matrix.url_config";
import { AdminSeatMatrixSeatListSchema } from "@/app/frontend_admin/admin_seats_shifts_lockers/seats_matrix/schemas/AdminSeatsMatrixApiSchema";
import { apiFetch, createIdempotencyKey } from "@/app/frontend_admin/lib/api";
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

export async function fetchAdminSeatMatrixSeatMatrix() {
  const payload = await apiFetch<unknown>(ADMIN_SEAT_MATRIX_URLS.SEAT_MATRIX);
  return parseApiResponseData(normalizeSeatMatrixEnvelope(payload), AdminSeatMatrixSeatListSchema);
}

export async function updateAdminSeatMatrixStatus(seatId: string, status: string) {
  return apiFetch<unknown>(`${ADMIN_SEAT_MATRIX_URLS.SEAT_MATRIX}/${encodeURIComponent(seatId)}/status`, {
    method: 'PATCH',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify({ status }),
  });
}

export async function createAdminMatrixSeat(body: {
  branchId: string;
  seatCode: string;
  zoneLabel?: string;
}) {
  return apiFetch<unknown>('/api/v1/admin/seats', {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

