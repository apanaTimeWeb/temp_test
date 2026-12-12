import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminSeats(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/seats${qs}`, { method: 'GET' });
}

export async function updateAdminSeatStatus(
  seatId: string,
  body: { status: 'MAINTENANCE' | 'FREE'; lastMaintenanceDate: string },
) {
  return apiFetch<unknown>(`/api/v1/admin/seats/${encodeURIComponent(seatId)}`, {
    method: 'PATCH',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
