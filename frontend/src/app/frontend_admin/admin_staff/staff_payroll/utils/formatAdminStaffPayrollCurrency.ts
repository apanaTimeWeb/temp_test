import { ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY } from '@/app/frontend_admin/admin_staff/staff_payroll/constants/admin_staff_payroll.constants';

export function formatAdminStaffPayrollCurrency(amountRupees: number, decimals = 0): string {
  const safe = Number.isFinite(amountRupees) ? amountRupees : 0;
  const locale = typeof document !== 'undefined' && document.documentElement.lang === 'hi' ? 'hi-IN' : 'en-IN';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}
