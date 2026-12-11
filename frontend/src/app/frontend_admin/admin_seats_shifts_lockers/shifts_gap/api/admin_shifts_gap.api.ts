import { apiFetch } from '@/lib/api';

export async function fetchAdminShiftsGap(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/shifts/gap${qs}`, { method: 'GET' });
}
