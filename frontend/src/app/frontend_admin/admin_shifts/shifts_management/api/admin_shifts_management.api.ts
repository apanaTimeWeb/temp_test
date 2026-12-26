import { ADMIN_SHIFTS_MANAGEMENT_API } from '@/app/frontend_admin/admin_shifts/shifts_management/config/admin_shifts_management.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminShifts(branchId?: string, page = 1, limit = 100) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  const normalizedBranchId = branchId?.trim();
  if (normalizedBranchId && normalizedBranchId.toUpperCase() !== 'ALL') {
    params.set('branchId', normalizedBranchId);
  }
  return apiFetch<unknown>(`${ADMIN_SHIFTS_MANAGEMENT_API.LIST}?${params.toString()}`, { method: 'GET' });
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
  idempotencyKey: string
) {
  return apiFetch<Record<string, unknown>>(ADMIN_SHIFTS_MANAGEMENT_API.LIST, {
    method: 'POST',
    idempotencyKey,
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
  idempotencyKey: string
) {
  return apiFetch<unknown>(ADMIN_SHIFTS_MANAGEMENT_API.BY_ID(shiftId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function deleteAdminShift(shiftId: string, idempotencyKey: string) {
  return apiFetch<unknown>(ADMIN_SHIFTS_MANAGEMENT_API.BY_ID(shiftId), {
    method: 'DELETE',
    idempotencyKey,
  });
}
