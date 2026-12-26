// RESPONSIBILITY: HTTP status, default currency, period helpers, and structural skeleton constants owned by admin_staff / staff_payroll.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY = 'INR' as const;

export const ADMIN_STAFF_PAYROLL_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export function getDynamicPayrollMonths(extraMonths: readonly string[] = [], locale = 'en-IN'): Array<{ id: string; label: string }> {
  const now = new Date();
  const seen = new Set<string>();
  const months: Array<{ id: string; label: string }> = [];
  const intlLocale = locale === 'hi' ? 'hi-IN' : locale === 'en' ? 'en-IN' : locale;
  const fmt = new Intl.DateTimeFormat(intlLocale, { month: 'long', year: 'numeric' });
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

export const ADMIN_STAFF_PAYROLL_SKELETON_KPIS = [
  'staff-pay-skel-kpi-1',
  'staff-pay-skel-kpi-2',
  'staff-pay-skel-kpi-3',
  'staff-pay-skel-kpi-4',
] as const;

export const ADMIN_STAFF_PAYROLL_SKELETON_ROWS = [
  'staff-pay-skel-row-1',
  'staff-pay-skel-row-2',
  'staff-pay-skel-row-3',
  'staff-pay-skel-row-4',
  'staff-pay-skel-row-5',
] as const;
