import { ADMIN_ACCOUNTS_SEAT_GAP_REPORT_API } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/config/admin_accounts_seat_gap_report.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminSeatGapReport(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<Record<string, unknown>>(`${ADMIN_ACCOUNTS_SEAT_GAP_REPORT_API.SEAT_GAP}${qs}`, { method: 'GET' });
}
