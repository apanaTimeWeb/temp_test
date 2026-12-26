// utils/AdminAssetsRegisterFormatters.ts

export function adminAssetsRegisterFormatCurrency(
  amountMinor: number,
  locale = 'en-IN',
  currency = 'INR',
): string {
  const amountMajor = (amountMinor ?? 0) / 100;
  const resolvedCurrency = /^[A-Z]{3}$/.test(currency.trim().toUpperCase())
    ? currency.trim().toUpperCase()
    : 'INR';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: resolvedCurrency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amountMajor);
}

export function adminAssetsRegisterFormatDate(dateStr?: string | null, locale = 'en-IN'): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function getDaysUntilExpiry(expiryDateStr?: string | null): number | null {
  if (!expiryDateStr) return null;
  const expiryDate = new Date(expiryDateStr);
  if (Number.isNaN(expiryDate.getTime())) return null;
  const expiryUtc = Date.UTC(expiryDate.getUTCFullYear(), expiryDate.getUTCMonth(), expiryDate.getUTCDate());
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.ceil((expiryUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export function isExpiringSoon(expiryDateStr?: string | null, daysThreshold = 30): boolean {
  const days = getDaysUntilExpiry(expiryDateStr);
  return days !== null && days >= 0 && days <= daysThreshold;
}

export const formatPaiseToRupees = adminAssetsRegisterFormatCurrency;
export const formatAssetDate = adminAssetsRegisterFormatDate;

