// RESPONSIBILITY: Locale-aware currency and minor-unit conversion utilities for admin_dashboard/dashboard_overview.
import {
  ADMIN_DASHBOARD_DEFAULT_CURRENCY,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';

function normalizeCurrencyCode(currency = ADMIN_DASHBOARD_DEFAULT_CURRENCY): string {
  const upper = currency.trim().toUpperCase();
  return /^[A-Z]{3}$/.test(upper) ? upper : ADMIN_DASHBOARD_DEFAULT_CURRENCY;
}

/**
 * Returns the ISO 4217 minor-unit divisor for a currency code (e.g. 100 for INR/USD, 1 for JPY, 1000 for KWD).
 */
export function getCurrencySubunitDivisor(currency = ADMIN_DASHBOARD_DEFAULT_CURRENCY): number {
  const safeCurrency = normalizeCurrencyCode(currency);
  const digits = new Intl.NumberFormat('en', { style: 'currency', currency: safeCurrency }).resolvedOptions().maximumFractionDigits ?? 2;
  return 10 ** digits;
}

/**
 * Converts a minor-unit integer/string monetary value (paise, cents, fils) into major units safely.
 */
export function convertMinorToMajor(
  amountMinor: number | string | null | undefined,
  currency = ADMIN_DASHBOARD_DEFAULT_CURRENCY,
): number {
  const parsed = typeof amountMinor === 'string' ? Number(amountMinor) : amountMinor;
  if (typeof parsed !== 'number' || !Number.isFinite(parsed)) {
    return 0;
  }
  return parsed / getCurrencySubunitDivisor(currency);
}

/**
 * Formats a major-unit monetary value using Intl.NumberFormat for the active locale and ISO currency code.
 */
export function formatAdminDashboardCurrency(
  amountMajor: number,
  locale = 'en',
  currency = ADMIN_DASHBOARD_DEFAULT_CURRENCY,
): string {
  const safeAmount = Number.isFinite(amountMajor) ? amountMajor : 0;
  const safeCurrency = normalizeCurrencyCode(currency);
  const intlLocale = locale === 'hi' ? 'hi-IN' : 'en-IN';
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency: safeCurrency,
  }).format(safeAmount);
}

/**
 * Formats an integer/string minor-unit monetary amount (paise, cents, etc.)
 * into a locale-aware display string without inline division in JSX.
 */
export function formatAdminDashboardCurrencyMinor(
  amountMinor: bigint | number | string | null | undefined,
  locale = 'en',
  currency = ADMIN_DASHBOARD_DEFAULT_CURRENCY,
): string {
  const code = normalizeCurrencyCode(currency);
  const formatter = new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { style: 'currency', currency: code });
  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  const divisor = 10n ** BigInt(digits);
  const amount = BigInt(amountMinor ?? 0);
  const whole = amount / divisor;
  const remainder = (amount < 0n ? -amount : amount) % divisor;
  // Retain the minus sign for subunit losses and avoid converting bigint balances to doubles.
  return formatter.formatToParts(amount < 0n && whole === 0n ? -0 : whole)
    .map(part => part.type === 'fraction' ? remainder.toString().padStart(digits, '0') : part.value)
    .join('');
}
