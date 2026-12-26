// RESPONSIBILITY: Typed API client adapter for admin_seats_management with ApiResponseError metadata preservation.

import { ADMIN_SEATS_MANAGEMENT_API } from '@/app/frontend_admin/admin_seats/seats_management/config/admin_seats_management.url_config';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

export type AdminSeatBackendStatus = 'FREE' | 'OCCUPIED' | 'EXPIRING' | 'MAINTENANCE' | 'BROKEN';

function toApiError(
  res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string; validationErrors?: unknown },
  fallbackMessage: string,
): ApiResponseError {
  return new ApiResponseError(res.message || fallbackMessage, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
    validationErrors: Array.isArray(res.validationErrors) ? res.validationErrors : undefined,
  });
}

function extractSeatRows(data: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(data)) return data as Array<Record<string, unknown>>;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: Array<Record<string, unknown>> }).items;
  }
  return [];
}

export async function fetchAdminSeats(branchId?: string): Promise<Array<Record<string, unknown>>> {
  const baseParams = new URLSearchParams({ limit: '100' });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    baseParams.set('branchId', branchId);
  }
  const allRows: Array<Record<string, unknown>> = [];
  let page = 1;
  let totalPages = 1;
  do {
    const params = new URLSearchParams(baseParams);
    params.set('page', String(page));
    const res = await apiFetch<unknown>(`${ADMIN_SEATS_MANAGEMENT_API.LIST}?${params.toString()}`, {
      method: 'GET',
    });
    if (!res.success) {
      throw toApiError(res, 'Failed to load seats');
    }
    allRows.push(...extractSeatRows(res.data));
    const metaTotalPages =
      res.meta && typeof res.meta.totalPages === 'number' && res.meta.totalPages > 0
        ? res.meta.totalPages
        : 1;
    totalPages = metaTotalPages;
    page += 1;
  } while (page <= totalPages && page <= 100);
  return allRows;
}

export async function createAdminSeat(
  body: {
    branchId: string;
    seatCode: string;
    zoneLabel?: string;
    floorLabel?: string;
    shiftId?: string;
    status?: AdminSeatBackendStatus;
    maintenanceNote?: string;
  },
  idempotencyKey: string,
): Promise<unknown> {
  const res = await apiFetch<unknown>(ADMIN_SEATS_MANAGEMENT_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) {
    throw toApiError(res, 'Failed to create seat');
  }
  return res.data;
}

export async function updateAdminSeatStatus(
  seatId: string,
  body: {
    seatCode?: string;
    zoneLabel?: string | null;
    floorLabel?: string | null;
    shiftId?: string | null;
    status?: AdminSeatBackendStatus;
    maintenanceNote?: string | null;
    lastMaintenanceDate?: string;
  },
  idempotencyKey: string,
): Promise<unknown> {
  const res = await apiFetch<unknown>(ADMIN_SEATS_MANAGEMENT_API.BY_ID(seatId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) {
    throw toApiError(res, 'Failed to update seat status');
  }
  return res.data;
}

export interface AdminSeatShiftOption {
  id: string;
  branchId: string;
  name: string;
  startTime: string;
  endTime: string;
}

export async function fetchAdminSeatShifts(branchId?: string): Promise<AdminSeatShiftOption[]> {
  const params = new URLSearchParams();
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  const qs = params.toString();
  const res = await apiFetch<unknown>(`${ADMIN_SEATS_MANAGEMENT_API.SHIFTS}${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
  if (!res.success || !Array.isArray(res.data)) return [];
  return res.data
    .map((item) => {
      const r = item as Record<string, unknown>;
      return {
        id: typeof r.id === 'string' ? r.id : '',
        branchId: typeof r.branchId === 'string' ? r.branchId : '',
        name: typeof r.name === 'string' ? r.name : '',
        startTime: typeof r.startTime === 'string' ? r.startTime : '',
        endTime: typeof r.endTime === 'string' ? r.endTime : '',
      };
    })
    .filter((item) => Boolean(item.id && item.name));
}

export async function deleteAdminSeat(seatId: string, idempotencyKey: string): Promise<unknown> {
  const res = await apiFetch<unknown>(ADMIN_SEATS_MANAGEMENT_API.BY_ID(seatId), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) {
    throw toApiError(res, 'Failed to delete seat');
  }
  return res.data;
}
