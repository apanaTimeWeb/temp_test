import { ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY } from '@/app/frontend_admin/admin_shifts/shifts_gap/constants/admin_shifts_gap.constants';

export function formatAdminShiftsGapCurrency(
  amountRupees: number,
  locale = 'en',
  currency: string = ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY,
): string {
  const safeAmount = Number.isFinite(amountRupees) ? amountRupees : 0;
  return new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency',
    currency: currency || ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY,
    maximumFractionDigits: 0,
  }).format(safeAmount);
}
