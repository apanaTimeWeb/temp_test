import { apiFetch } from '@/app/frontend_admin/lib/api';

export async function fetchAdminSeatGapReport(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/accounting/reports/seat-gap${qs}`);
}
