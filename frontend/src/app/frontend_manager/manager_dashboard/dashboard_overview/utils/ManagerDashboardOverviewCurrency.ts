const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'OMR', 'JOD', 'TND', 'IQD', 'LYD']);
const SUBUNIT_DEFAULT = 100;
const SUBUNIT_THREE_DECIMAL = 1000;
const FRACTION_DIGITS_TWO = 2;
const FRACTION_DIGITS_THREE = 3;

/**
 * Formats a minor-unit monetary integer (paise/cents) into a locale-aware display string.
 */
export function managerDashboardOverviewFormatCurrency(
  amountMinor: number,
  currencyCode: string,
  locale: string,
): string {
  const safeAmount = Number.isFinite(amountMinor) ? amountMinor : 0;
  const code = currencyCode.trim().toUpperCase() || 'INR';
  const divisor = ZERO_DECIMAL_CURRENCIES.has(code)
    ? 1
    : THREE_DECIMAL_CURRENCIES.has(code)
      ? SUBUNIT_THREE_DECIMAL
      : SUBUNIT_DEFAULT;
  const fractionDigits = divisor === SUBUNIT_THREE_DECIMAL ? FRACTION_DIGITS_THREE : divisor === 1 ? 0 : FRACTION_DIGITS_TWO;

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(safeAmount / divisor);
}
