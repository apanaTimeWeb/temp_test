export function formatAdminMembersPlansInr(amountRupees: number, locale = 'en'): string {
  const safeAmount = Number.isFinite(amountRupees) ? amountRupees : 0;
  const hasFraction = !Number.isInteger(safeAmount);
  return new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function getAdminMembersPlansCurrencySymbol(locale = 'en'): string {
  const parts = new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency',
    currency: 'INR',
  }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value ?? 'INR';
}
