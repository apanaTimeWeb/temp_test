import { ADMIN_SHIFTS_GAP_API } from '@/app/frontend_admin/admin_shifts/shifts_gap/config/admin_shifts_gap.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminShiftsGap(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_SHIFTS_GAP_API.LIST}${qs}`, { method: 'GET' });
}
