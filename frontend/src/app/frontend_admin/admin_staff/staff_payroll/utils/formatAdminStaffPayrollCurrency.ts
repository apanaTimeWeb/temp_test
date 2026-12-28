import { ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY } from '@/app/frontend_admin/admin_staff/staff_payroll/constants/admin_staff_payroll.constants';

export function formatAdminStaffPayrollCurrency(
  amountRupees: number,
  decimals = 0,
  localeOverride?: string,
  currencyOverride?: string,
): string {
  const safe = Number.isFinite(amountRupees) ? amountRupees : 0;
  const resolved = localeOverride === 'hi'
    ? 'hi-IN'
    : localeOverride === 'en'
      ? 'en-IN'
      : (localeOverride || (typeof document !== 'undefined' && document.documentElement.lang === 'hi' ? 'hi-IN' : 'en-IN'));
  const rawCur = (currencyOverride ?? '').trim().toUpperCase();
  const safeCurrency = /^[A-Z]{3}$/.test(rawCur) ? rawCur : ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY;
  return new Intl.NumberFormat(resolved, {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}
