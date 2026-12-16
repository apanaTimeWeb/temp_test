function resolveFinanceLocale(): string {
  if (typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('hi')) {
    return 'hi-IN';
  }
  return 'en-IN';
}

export function formatAdminFinanceAutoSuspendCurrency(
  amountMajor: number,
  decimals = 0,
  currencyCode = 'INR',
): string {
  const safeAmount = Number.isFinite(amountMajor) ? amountMajor : 0;
  const safeCurrency = currencyCode && currencyCode.trim() ? currencyCode.trim().toUpperCase() : 'INR';
  return new Intl.NumberFormat(resolveFinanceLocale(), {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeAmount);
}
