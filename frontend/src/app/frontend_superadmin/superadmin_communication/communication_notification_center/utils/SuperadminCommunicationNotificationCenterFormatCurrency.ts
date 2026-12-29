// RESPONSIBILITY: Module-local minor-unit currency formatter for Superadmin Notification Center usage metrics (Rule 80 / Ext Rule 20).

export function superadminCommunicationNotificationCenterFormatCurrency(
  amountMinor: number,
  currencyCode = 'INR',
  locale = 'en-IN',
): string {
  const safeMinor = Number.isFinite(amountMinor) ? amountMinor : 0;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeMinor / 100);
}
