import { ADMIN_SEATS_MANAGEMENT_API } from '@/app/frontend_admin/admin_seats_shifts_lockers/seats_management/config/admin_seats_management.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminSeats(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_SEATS_MANAGEMENT_API.LIST}${qs}`, { method: 'GET' });
}

export async function updateAdminSeatStatus(
  seatId: string,
  body: { status: 'MAINTENANCE' | 'FREE'; lastMaintenanceDate: string },
  idempotencyKey?: string
) {
  return apiFetch<unknown>(ADMIN_SEATS_MANAGEMENT_API.BY_ID(seatId), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
