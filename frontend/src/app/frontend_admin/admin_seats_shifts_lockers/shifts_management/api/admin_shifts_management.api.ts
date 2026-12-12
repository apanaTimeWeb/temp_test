import { ADMIN_SHIFTS_MANAGEMENT_API } from '@/app/frontend_admin/admin_seats_shifts_lockers/shifts_management/config/admin_shifts_management.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminShifts(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_SHIFTS_MANAGEMENT_API.LIST}${qs}`, { method: 'GET' });
}

export async function createAdminShift(
  body: {
    branchId?: string;
    name: string;
    startTime: string;
    endTime: string;
    capacity: number;
    monthlyFeeMinor: number;
  },
  idempotencyKey?: string
) {
  return apiFetch<Record<string, unknown>>(ADMIN_SHIFTS_MANAGEMENT_API.LIST, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function updateAdminShift(
  shiftId: string,
  body: {
    name?: string;
    startTime?: string;
    endTime?: string;
    capacity?: number;
    status?: 'ACTIVE' | 'INACTIVE';
    monthlyFeeMinor?: number;
  },
  idempotencyKey?: string
) {
  return apiFetch<unknown>(ADMIN_SHIFTS_MANAGEMENT_API.BY_ID(shiftId), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function deleteAdminShift(shiftId: string, idempotencyKey?: string) {
  return apiFetch<unknown>(ADMIN_SHIFTS_MANAGEMENT_API.BY_ID(shiftId), {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}
