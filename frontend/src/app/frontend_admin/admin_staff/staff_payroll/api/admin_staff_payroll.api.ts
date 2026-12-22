import { ADMIN_STAFF_PAYROLL_API } from '@/app/frontend_admin/admin_staff/staff_payroll/config/admin_staff_payroll.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminStaffPayroll(branchId?: string) {
  const params = new URLSearchParams({ page: '1', limit: '100' });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  return apiFetch<Array<Record<string, unknown>>>(`${ADMIN_STAFF_PAYROLL_API.LIST}?${params.toString()}`, { method: 'GET' });
}

export async function fetchAdminStaffPayrollSlip(id: string) {
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_PAYROLL_API.SLIP(id), { method: 'GET' });
}

export async function disburseAdminStaffPayroll(
  body: {
    payrollId: string;
    paymentMethod: string;
    transactionRef?: string;
  },
  idempotencyKey: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_PAYROLL_API.DISBURSE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}
