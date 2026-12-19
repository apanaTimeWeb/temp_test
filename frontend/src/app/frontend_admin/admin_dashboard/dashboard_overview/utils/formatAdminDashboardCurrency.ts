// RESPONSIBILITY: Locale-aware currency and minor-unit conversion utilities for admin_dashboard/dashboard_overview.
import {
  ADMIN_DASHBOARD_CURRENCY_SUBUNIT_MAP,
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
  return ADMIN_DASHBOARD_CURRENCY_SUBUNIT_MAP[safeCurrency] ?? 100;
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
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

/**
 * Formats an integer/string minor-unit monetary amount (paise, cents, etc.)
 * into a locale-aware display string without inline division in JSX.
 */
export function formatAdminDashboardCurrencyMinor(
  amountMinor: number | string | null | undefined,
  locale = 'en',
  currency = ADMIN_DASHBOARD_DEFAULT_CURRENCY,
): string {
  const major = convertMinorToMajor(amountMinor, currency);
  return formatAdminDashboardCurrency(major, locale, currency);
}
