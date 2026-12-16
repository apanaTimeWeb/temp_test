import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';

export const ADMIN_STAFF_PAYROLL_ROUTES = {
  INDEX: ADMIN_ROUTES.STAFF_PAYROLL,
} as const;

export const ADMIN_STAFF_PAYROLL_API = {
  LIST: '/api/v1/admin/staff_payroll',
  DISBURSE: '/api/v1/admin/staff_payroll/disburse',
  SLIP: (id: string) => `/api/v1/admin/staff_payroll/${id}/slip`,
} as const;

export function getDynamicPayrollMonths(extraMonths: readonly string[] = []): Array<{ id: string; label: string }> {
  const now = new Date();
  const seen = new Set<string>();
  const months: Array<{ id: string; label: string }> = [];
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
  for (let i = 0; i < 4; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const id = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!seen.has(id)) {
      seen.add(id);
      months.push({ id, label: fmt.format(d) });
    }
  }
  for (const raw of extraMonths) {
    if (!raw || seen.has(raw) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) continue;
    seen.add(raw);
    const [y, m] = raw.split('-').map(Number);
    months.push({ id: raw, label: fmt.format(new Date(y!, (m ?? 1) - 1, 1)) });
  }
  return months.sort((a, b) => b.id.localeCompare(a.id));
}

export const PAYROLL_MONTHS = getDynamicPayrollMonths();
