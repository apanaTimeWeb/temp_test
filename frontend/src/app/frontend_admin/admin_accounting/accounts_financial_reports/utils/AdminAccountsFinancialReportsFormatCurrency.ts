export function resolveSafeCurrency(currency?: string): string {
  const code = (currency ?? '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) return 'INR';
  try {
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: code });
    return code;
  } catch {
    return 'INR';
  }
}

export function resolveCurrencyFractionDigits(currency = 'INR', locale = 'en-IN'): number {
  const safeCurrency = resolveSafeCurrency(currency);
  const resolvedLocale = locale === 'en' ? 'en-IN' : locale === 'hi' ? 'hi-IN' : locale;
  try {
    return new Intl.NumberFormat(resolvedLocale, { style: 'currency', currency: safeCurrency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

/** Convert integer minor units to the major currency unit using ISO currency precision. */
export function adminAccountingMinorToMajor(minorUnits: number, currency = 'INR', locale = 'en-IN'): number {
  const safeCurrency = resolveSafeCurrency(currency);
  const safeMinorUnits = Number.isFinite(minorUnits) ? Math.trunc(minorUnits) : 0;
  const fractionDigits = resolveCurrencyFractionDigits(safeCurrency, locale);
  return safeMinorUnits / (10 ** fractionDigits);
}

/** Format a minor-unit amount using the active UI locale; defaults to the app's INR contract. */
export function formatAdminAccountingCurrency(minorUnits: number, locale = 'en-IN', currency = 'INR'): string {
  const safeCurrency = resolveSafeCurrency(currency);
  const resolvedLocale = locale === 'en' ? 'en-IN' : locale === 'hi' ? 'hi-IN' : locale;
  const fractionDigits = resolveCurrencyFractionDigits(safeCurrency, resolvedLocale);
  return new Intl.NumberFormat(resolvedLocale, {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(adminAccountingMinorToMajor(minorUnits, safeCurrency, resolvedLocale));
}
