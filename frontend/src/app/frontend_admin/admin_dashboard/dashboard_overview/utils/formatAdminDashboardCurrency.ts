export function formatAdminDashboardCurrency(amountRupees: number, locale = 'en', currency = 'INR'): string {
  const safeAmount = Number.isFinite(amountRupees) ? amountRupees : 0;
  const safeCurrency = /^[A-Z]{3}$/.test(currency.trim().toUpperCase()) ? currency.trim().toUpperCase() : 'INR';
  return new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency',
    currency: safeCurrency,
    maximumFractionDigits: 0,
  }).format(safeAmount);
}
