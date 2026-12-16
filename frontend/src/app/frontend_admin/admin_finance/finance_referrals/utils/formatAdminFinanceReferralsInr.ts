function resolveFinanceLocale(): string {
  if (typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('hi')) {
    return 'hi-IN';
  }
  return 'en-IN';
}

export function formatAdminFinanceReferralsInr(
  amountMajor: number,
  decimals = 0,
  currencyCode = 'INR',
): string {
  const safeAmount = Number.isFinite(amountMajor) ? amountMajor : 0;
  const safeCurrency = currencyCode && /^[A-Z]{3}$/.test(currencyCode.trim().toUpperCase()) ? currencyCode.trim().toUpperCase() : 'INR';
  return new Intl.NumberFormat(resolveFinanceLocale(), {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeAmount);
}

export function getAdminFinanceReferralsCurrencySymbol(currencyCode = 'INR'): string {
  const safeCurrency = currencyCode && /^[A-Z]{3}$/.test(currencyCode.trim().toUpperCase()) ? currencyCode.trim().toUpperCase() : 'INR';
  const parts = new Intl.NumberFormat(resolveFinanceLocale(), {
    style: 'currency',
    currency: safeCurrency,
  }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value ?? safeCurrency;
}
