function resolveIntlLocale(locale: string): string {
  if (locale === 'hi') return 'hi-IN';
  if (!locale || locale === 'en') return 'en-IN';
  return locale;
}

export function formatAdminMembersDirectoryCurrency(
  amountMajor: number,
  locale = 'en',
  decimals = 0,
  currencyCode = 'INR',
): string {
  const safeAmount = Number.isFinite(amountMajor) ? amountMajor : 0;
  const currency = /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  return new Intl.NumberFormat(resolveIntlLocale(locale), {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeAmount);
}

export function getAdminMembersDirectoryCurrencyMinorDivisor(currencyCode = 'INR'): number {
  const currency = /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  try {
    const digits = new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
    return 10 ** digits;
  } catch {
    return 100;
  }
}

export function getAdminMembersDirectoryCurrencySymbol(locale = 'en', currencyCode = 'INR'): string {
  const currency = /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  const parts = new Intl.NumberFormat(resolveIntlLocale(locale), {
    style: 'currency',
    currency,
  }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value ?? currency;
}
