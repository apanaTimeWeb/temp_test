export function formatAdminDashboardCurrency(amountRupees: number, locale = 'en', currency = 'INR'): string {
  const safeAmount = Number.isFinite(amountRupees) ? amountRupees : 0;
  const safeCurrency = /^[A-Z]{3}$/.test(currency.trim().toUpperCase()) ? currency.trim().toUpperCase() : 'INR';
  return new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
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
  currency = 'INR',
): string {
  const parsed = typeof amountMinor === 'string' ? Number(amountMinor) : amountMinor;
  const safeMinor = typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : 0;
  const safeCurrency = /^[A-Z]{3}$/.test(currency.trim().toUpperCase()) ? currency.trim().toUpperCase() : 'INR';
  const subunitMap: Record<string, number> = {
    JPY: 1, KRW: 1, VND: 1, CLP: 1,
    KWD: 1000, BHD: 1000, OMR: 1000, JOD: 1000, TND: 1000, IQD: 1000, LYD: 1000,
  };
  const divisor = subunitMap[safeCurrency] ?? 100;
  return formatAdminDashboardCurrency(safeMinor / divisor, locale, safeCurrency);
}
