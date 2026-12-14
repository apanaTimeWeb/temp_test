import { ADMIN_STAFF_PAYROLL_API } from '@/app/frontend_admin/admin_staff/staff_payroll/config/admin_staff_payroll.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminStaffPayroll(branchId?: string) {
  const params = new URLSearchParams();
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  const query = params.toString();
  const url = query
    ? `${ADMIN_STAFF_PAYROLL_API.LIST}?${query}`
    : ADMIN_STAFF_PAYROLL_API.LIST;
  return apiFetch<Array<Record<string, unknown>>>(url, { method: 'GET' });
}

export async function disburseAdminStaffPayroll(
  body: {
    payrollId: string;
    paymentMethod: string;
    transactionRef?: string;
  },
  idempotencyKey: string,
) {
  return apiFetch(ADMIN_STAFF_PAYROLL_API.DISBURSE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}
