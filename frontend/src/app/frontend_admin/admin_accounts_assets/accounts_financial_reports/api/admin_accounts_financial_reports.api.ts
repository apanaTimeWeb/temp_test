import { apiFetch } from '@/lib/api';

export async function fetchAdminFinancialReports(params?: {
  branchId?: string;
  startDate?: string;
  endDate?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all') qs.set('branchId', params.branchId);
  if (params?.startDate && params?.endDate) {
    qs.set('startDate', params.startDate);
    qs.set('endDate', params.endDate);
  }
  const url = qs.toString()
    ? `/api/v1/admin/accounting/reports/financial?${qs.toString()}`
    : '/api/v1/admin/accounting/reports/financial';
  return apiFetch<Record<string, unknown>>(url, { method: 'GET' });
}
