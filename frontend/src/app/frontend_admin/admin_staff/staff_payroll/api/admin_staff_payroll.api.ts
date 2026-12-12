import { ADMIN_STAFF_PAYROLL_API } from '@/app/frontend_admin/admin_staff/staff_payroll/config/admin_staff_payroll.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminStaffPayroll() {
  return apiFetch<Array<Record<string, unknown>>>(ADMIN_STAFF_PAYROLL_API.LIST, { method: 'GET' });
}

export async function disburseAdminStaffPayroll(
  body: {
    payrollId: string;
    paymentMethod: string;
    transactionRef?: string;
  },
  idempotencyKey?: string,
) {
  return apiFetch(ADMIN_STAFF_PAYROLL_API.DISBURSE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
