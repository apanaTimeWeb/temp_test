import { ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY } from '@/app/frontend_admin/admin_shifts/shifts_management/constants/admin_shifts_management.constants';

export function formatAdminShiftsManagementCurrency(
  amountRupees: number,
  locale = 'en',
  currency: string = ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY,
): string {
  const safeAmount = Number.isFinite(amountRupees) ? amountRupees : 0;
  return new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency',
    currency: currency || ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY,
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

export function getAdminShiftsManagementCurrencySymbol(
  locale = 'en',
  currency: string = ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY,
): string {
  const parts = new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency',
    currency: currency || ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY,
  }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value ?? currency;
}
