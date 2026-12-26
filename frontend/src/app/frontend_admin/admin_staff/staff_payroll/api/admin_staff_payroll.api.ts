import { ADMIN_STAFF_PAYROLL_API } from '@/app/frontend_admin/admin_staff/staff_payroll/config/admin_staff_payroll.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminStaffPayroll(branchId?: string) {
  const build = (page: number) => {
    const params = new URLSearchParams({ page: String(page), limit: '100' });
    if (branchId && branchId !== 'all' && branchId !== 'ALL') params.set('branchId', branchId);
    return `${ADMIN_STAFF_PAYROLL_API.LIST}?${params.toString()}`;
  };
  const first = await apiFetch<Array<Record<string, unknown>>>(build(1), { method: 'GET' });
  if (!first.success || !Array.isArray(first.data)) return first;
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? first.data.length) / 100)) || 1));
  if (totalPages <= 1) return first;
  const byId = new Map<string, Record<string, unknown>>();
  first.data.forEach((r, i) => byId.set(String(r.id ?? `0-${i}`), r));
  for (let p = 2; p <= totalPages; p++) {
    const next = await apiFetch<Array<Record<string, unknown>>>(build(p), { method: 'GET' });
    if (!next.success) return next;
    if (Array.isArray(next.data)) next.data.forEach((r, i) => byId.set(String(r.id ?? `${p}-${i}`), r));
  }
  return { ...first, data: Array.from(byId.values()) };
}

export async function fetchAdminStaffPayrollSlip(id: string) {
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_PAYROLL_API.SLIP(id), { method: 'GET' });
}

export async function disburseAdminStaffPayroll(
  body: {
    payrollId: string;
    paymentMethod: string;
    transactionRef?: string;
    notes?: string;
  },
  idempotencyKey: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_PAYROLL_API.DISBURSE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function updateAdminStaffPayrollStatus(
  id: string,
  body: { status: 'ON_HOLD' | 'PENDING'; reason?: string },
  idempotencyKey: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_PAYROLL_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function createAdminStaffPayroll(
  body: {
    branchId: string;
    staffId: string;
    payrollMonth: string;
    baseSalaryMinor: string;
    grossAmountMinor: string;
    allowancesMinor?: string;
    deductionsMinor?: string;
    advanceSalaryDeductionMinor?: string;
    currency?: string;
  },
  idempotencyKey: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_PAYROLL_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}
