import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminShifts(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/shifts${qs}`, { method: 'GET' });
}

export async function createAdminShift(body: {
  branchId?: string;
  name: string;
  startTime: string;
  endTime: string;
  capacity: number;
  monthlyFeeMinor: number;
}) {
  return apiFetch<Record<string, unknown>>('/api/v1/admin/shifts', {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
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
) {
  return apiFetch<unknown>(`/api/v1/admin/shifts/${encodeURIComponent(shiftId)}`, {
    method: 'PATCH',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function deleteAdminShift(shiftId: string) {
  return apiFetch<unknown>(`/api/v1/admin/shifts/${encodeURIComponent(shiftId)}`, {
    method: 'DELETE',
    idempotencyKey: createIdempotencyKey(),
  });
}
