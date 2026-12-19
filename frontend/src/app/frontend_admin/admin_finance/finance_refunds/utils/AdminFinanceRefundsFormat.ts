// RESPONSIBILITY: Locale-aware currency formatting helpers for finance_refunds (date helpers re-exported from adminFinanceRefundsDateRange).

import {
  computeRefundTimeWindowBounds,
  formatDate,
  getAdminFinanceRefundsLocale,
  matchesAdminFinanceRefundDateRange,
  parseAdminFinanceDisplayDate,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsDateRange';

export {
  computeRefundTimeWindowBounds,
  formatDate,
  matchesAdminFinanceRefundDateRange,
  parseAdminFinanceDisplayDate,
};

export function formatCurrency(amountMinor: number, currency: string, locale: string): string {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) {
    throw new RangeError('Finance currency amounts must be safe nonnegative integers in minor units.');
  }
  const fractionDigits =
    new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / 10 ** fractionDigits);
}

/** API-record formatter: absent currency/unit metadata is unknown, never silently treated as INR or paise. */
export function formatAdminFinanceApiAmount(
  amount: number,
  currencyCode: string | undefined,
  amountUnit: 'minor' | 'major' | undefined,
): string {
  if (!currencyCode || !/^[A-Z]{3}$/.test(currencyCode) || !Number.isFinite(amount) || amount < 0 || amountUnit === undefined) {
    return '—';
  }
  const locale = getAdminFinanceRefundsLocale();
  if (amountUnit === 'minor') {
    if (!Number.isSafeInteger(amount)) return '—';
    return formatCurrency(amount, currencyCode, locale);
  }
  return new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode }).format(amount);
}

export function resolveRefundFractionDigits(currencyCode = 'INR', locale = getAdminFinanceRefundsLocale()): number {
  const safeCurrency = currencyCode && /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: safeCurrency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

export function resolveRefundMajorAmount(
  amount: number,
  currencyCode: string | undefined,
  amountUnit: 'minor' | 'major' | undefined,
): number {
  if (!Number.isFinite(amount)) return 0;
  if (amountUnit === 'minor') {
    const digits = resolveRefundFractionDigits(currencyCode ?? 'INR');
    return amount / 10 ** digits;
  }
  return amount;
}

export function formatRefundMajorAmount(
  amountMajor: number,
  currencyCode = 'INR',
  decimals?: number,
): string {
  const locale = getAdminFinanceRefundsLocale();
  const safeCurrency = currencyCode && /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  const safeAmount = Number.isFinite(amountMajor) ? amountMajor : 0;
  const opts: Intl.NumberFormatOptions = {
    style: 'currency',
    currency: safeCurrency,
  };
  if (typeof decimals === 'number') {
    opts.minimumFractionDigits = decimals;
    opts.maximumFractionDigits = decimals;
  }
  return new Intl.NumberFormat(locale, opts).format(safeAmount);
}
