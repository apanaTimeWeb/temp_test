// RESPONSIBILITY: BigInt-safe currency, date, and safe error-message formatters for assets maintenance viewer.
// FLOW: components/ | hooks/ -> adminAssetsMaintenanceFormatters.ts

export function formatMinorCurrency(
  amountMinor: string | number | null | undefined,
  currency = 'INR',
  locale = 'en-IN',
): string {
  const normalizedCurrency = currency.trim().toUpperCase();
  if (normalizedCurrency === 'MIXED') return '—';
  const safeCurrency = /^[A-Z]{3}$/.test(normalizedCurrency) ? normalizedCurrency : 'INR';
  const raw = String(amountMinor ?? '0').trim();
  if (!/^\d+$/.test(raw)) return '—';

  const minor = BigInt(raw);
  const whole = minor / 100n;
  const fraction = minor % 100n;
  const fractionNum = Number(fraction);
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: fraction === 0n ? 0 : 2,
    maximumFractionDigits: 2,
  });

  if (whole <= BigInt(Number.MAX_SAFE_INTEGER)) {
    return formatter.format(Number(whole) + fractionNum / 100);
  }
  const formattedWhole = new Intl.NumberFormat(locale).format(whole);
  return `${safeCurrency} ${formattedWhole}${fraction === 0n ? '' : `.${String(fractionNum).padStart(2, '0')}`}`;
}

export function formatMaintenanceDate(dateStr?: string | null, locale = 'en-IN'): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}
