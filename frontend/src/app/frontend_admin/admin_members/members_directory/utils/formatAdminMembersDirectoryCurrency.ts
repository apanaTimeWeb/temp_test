export function formatAdminMembersDirectoryCurrency(
  amountMajor: number,
  locale = 'en',
  decimals = 0,
  currencyCode = 'INR',
): string {
  const safeAmount = Number.isFinite(amountMajor) ? amountMajor : 0;
  const currency = /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  return new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeAmount);
}

export function getAdminMembersDirectoryCurrencySymbol(locale = 'en', currencyCode = 'INR'): string {
  const currency = /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  const parts = new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency',
    currency,
  }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value ?? currency;
}
