import { ADMIN_SHIFTS_GAP_API } from '@/app/frontend_admin/admin_seats_shifts_lockers/shifts_gap/config/admin_shifts_gap.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminShiftsGap(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_SHIFTS_GAP_API.LIST}${qs}`, { method: 'GET' });
}
