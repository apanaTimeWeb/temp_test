import { ADMIN_SEATS_MANAGEMENT_API } from '@/app/frontend_admin/admin_seats/seats_management/config/admin_seats_management.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminSeats(branchId?: string): Promise<Array<Record<string, unknown>>> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_SEATS_MANAGEMENT_API.LIST}${qs}`, { method: 'GET' });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load seats');
  }
  const rows = Array.isArray(res.data)
    ? res.data
    : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
      ? ((res.data as { items: unknown[] }).items)
      : [];
  return rows as Array<Record<string, unknown>>;
}

export async function updateAdminSeatStatus(
  seatId: string,
  body: { status: 'MAINTENANCE' | 'FREE'; lastMaintenanceDate: string },
  idempotencyKey: string
): Promise<unknown> {
  const res = await apiFetch<unknown>(ADMIN_SEATS_MANAGEMENT_API.BY_ID(seatId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to update seat status');
  }
  return res.data;
}
