import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/config/manager_accounts_seat_gap_report.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchManagerSeatGapReport() {
  return apiFetch<unknown>(MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.LIST, { method: 'GET' });
}

export async function fetchManagerSeatGapEnquiries() {
  return apiFetch<unknown>(MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API.ENQUIRIES, { method: 'GET' });
}
