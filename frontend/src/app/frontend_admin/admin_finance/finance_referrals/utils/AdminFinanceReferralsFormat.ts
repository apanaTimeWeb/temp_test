import { getAdminFinanceLocale } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/AdminFinanceReferralsLocale';

export function formatCurrency(amountMinor: number, currency: string, locale: string): string {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) throw new RangeError('Finance currency amounts must be safe nonnegative integers in minor units.');
  const safeMinor = amountMinor;
  const fractionDigits = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(safeMinor / (10 ** fractionDigits));
}

export function formatAdminFinanceCurrency(amountMinor: number, currency = 'INR'): string {
  return formatCurrency(amountMinor, currency, getAdminFinanceLocale());
}

export type AdminFinanceReferralsDateHorizon = 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

export function isValidReferralHorizon(val: string | null): val is AdminFinanceReferralsDateHorizon {
  return val === 'all' || val === 'today' || val === 'this_week' || val === 'this_month' || val === 'custom';
}

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function resolveReferralDateWindow(
  timeRange: AdminFinanceReferralsDateHorizon,
  customStartDate: string,
  customEndDate: string,
): { dateFrom?: string; dateTo?: string } {
  if (timeRange === 'all') return {};
  const today = new Date();
  if (timeRange === 'today') {
    const iso = toLocalIsoDate(today);
    return { dateFrom: iso, dateTo: iso };
  }
  if (timeRange === 'this_week') {
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    return { dateFrom: toLocalIsoDate(start), dateTo: toLocalIsoDate(today) };
  }
  if (timeRange === 'this_month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { dateFrom: toLocalIsoDate(start), dateTo: toLocalIsoDate(today) };
  }
  return {
    ...(customStartDate ? { dateFrom: customStartDate } : {}),
    ...(customEndDate ? { dateTo: customEndDate } : {}),
  };
}
