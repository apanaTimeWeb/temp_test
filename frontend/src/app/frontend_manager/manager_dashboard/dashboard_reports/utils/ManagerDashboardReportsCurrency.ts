/** Locale- and currency-aware formatting helpers for Manager Dashboard Reports (supporting minor & major units). */
const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'OMR', 'JOD', 'TND', 'IQD', 'LYD']);

export function formatManagerDashboardReportsCurrency(
  amount: number,
  currencyCode = 'INR',
  locale = 'en-IN',
  isMinor = false,
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const code = currencyCode.trim().toUpperCase() || 'INR';
  const divisor = !isMinor ? 1 : ZERO_DECIMAL_CURRENCIES.has(code) ? 1 : THREE_DECIMAL_CURRENCIES.has(code) ? 1000 : 100;
  const fractionDigits = !isMinor ? 0 : divisor === 1000 ? 3 : divisor === 1 ? 0 : 2;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(safeAmount / divisor);
}

export function formatManagerDashboardReportsPercent(value: number, locale = 'en-IN'): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  return `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(safeVal)}%`;
}
