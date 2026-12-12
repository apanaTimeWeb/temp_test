import { ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API } from '@/app/frontend_admin/admin_accounts_assets/accounts_financial_reports/config/admin_accounts_financial_reports.url_config';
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
    ? `${ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API.FINANCIAL}?${qs.toString()}`
    : ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API.FINANCIAL;
  return apiFetch<Record<string, unknown>>(url, { method: 'GET' });
}
