// RESPONSIBILITY: Locale-aware currency, null-safe display, and phone masking helpers for billing_revenue_reports.
const SUBUNIT_DIVISORS: Record<string, number> = {
  INR: 100, USD: 100, EUR: 100, GBP: 100,
  JPY: 1, KRW: 1, VND: 1, CLP: 1,
  KWD: 1000, BHD: 1000, OMR: 1000, JOD: 1000,
};

export function FormatCurrency(minorAmount: number, currency: string, locale: string): string {
  if (!Number.isFinite(minorAmount)) return '—';
  const code = currency.trim().toUpperCase();
  const divisor = SUBUNIT_DIVISORS[code];
  if (!divisor) return '—';
  const digits = divisor === 1000 ? 3 : divisor === 1 ? 0 : 2;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(minorAmount / divisor);
}

export function displayValue(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string') return value.trim().length > 0 ? value : '—';
  return String(value);
}

export function maskSensitivePhone(phone: string | null | undefined): string {
  const trimmed = (phone ?? '').trim();
  if (!trimmed || trimmed === '—') return '—';
  return trimmed.replace(/.(?=.{4})/g, '*');
}
