export function getAdminMembersCouponsCurrencySymbol(locale = 'en', currencyCode = 'INR'): string {
  const resolvedLocale = locale === 'hi' ? 'hi-IN' : locale === 'en' ? 'en-IN' : (locale.trim() || 'en-IN');
  const currency = /^[A-Z]{3}$/.test(currencyCode.trim().toUpperCase()) ? currencyCode.trim().toUpperCase() : 'INR';
  const parts = new Intl.NumberFormat(resolvedLocale, {
    style: 'currency',
    currency,
  }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value ?? currency;
}
