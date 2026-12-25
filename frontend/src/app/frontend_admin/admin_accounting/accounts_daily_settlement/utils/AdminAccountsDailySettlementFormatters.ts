// utils/AdminAccountsDailySettlementFormatters.ts

const ISO_CURRENCY_RE = /^[A-Z]{3}$/;
const fractionDigitsCache = new Map<string, number>();

export function normalizeSettlementCurrency(currencyCode?: string | null): string {
  const normalized = typeof currencyCode === 'string' ? currencyCode.trim().toUpperCase() : '';
  return ISO_CURRENCY_RE.test(normalized) ? normalized : 'INR';
}

export function getSettlementCurrencySpec(currencyCode?: string | null): { code: string; divisor: number; decimals: number } {
  const code = normalizeSettlementCurrency(currencyCode);
  let decimals = fractionDigitsCache.get(code);
  if (decimals === undefined) {
    try {
      decimals = new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
    } catch {
      decimals = 2;
    }
    fractionDigitsCache.set(code, decimals);
  }
  return { code, divisor: 10 ** decimals, decimals };
}

export function getSettlementCurrencySymbol(currencyCode?: string | null, locale = 'en-IN'): string {
  const { code } = getSettlementCurrencySpec(currencyCode);
  try {
    const parts = new Intl.NumberFormat(locale, { style: 'currency', currency: code }).formatToParts(0);
    return parts.find((p) => p.type === 'currency')?.value ?? code;
  } catch {
    return code;
  }
}

/** Formats minor-unit integer amount to locale-aware currency display using Intl minor-unit exponent (Extended Rule 20). */
export function adminAccountsDailySettlementFormatCurrency(
  amountMinor: number,
  locale = 'en-IN',
  currencyCode?: string | null,
): string {
  const safeMinor = Number.isFinite(amountMinor) ? amountMinor : 0;
  const { code, divisor, decimals } = getSettlementCurrencySpec(currencyCode);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeMinor / divisor);
}

/** Formats minor-unit integer amount as a plain decimal string (for CSV/Excel cells & input defaults). */
export function formatMinorUnitsPlain(amountMinor: number, currencyCode?: string | null): string {
  const safeMinor = Number.isFinite(amountMinor) ? Math.trunc(amountMinor) : 0;
  const { divisor, decimals } = getSettlementCurrencySpec(currencyCode);
  if (decimals === 0) return String(safeMinor);
  const abs = Math.abs(safeMinor);
  const sign = safeMinor < 0 ? '-' : '';
  const whole = Math.trunc(abs / divisor);
  const frac = String(abs % divisor).padStart(decimals, '0');
  return `${sign}${whole}.${frac}`;
}

/** Parses major-unit decimal string into a safe integer minor-unit amount for the given ISO currency. */
export function parseMajorUnitsToMinor(raw: string, currencyCode?: string | null): number | null {
  const { decimals } = getSettlementCurrencySpec(currencyCode);
  const trimmed = raw.trim();
  const pattern = decimals === 0 ? /^\d+$/ : new RegExp(`^\\d+(?:\\.\\d{1,${decimals}})?$`);
  if (!pattern.test(trimmed)) return null;
  const [wholeStr = '0', fracStr = ''] = trimmed.split('.');
  const scale = BigInt(10) ** BigInt(decimals);
  const minorBig = BigInt(wholeStr) * scale + BigInt(decimals > 0 ? fracStr.padEnd(decimals, '0').slice(0, decimals) : '0');
  const minorNum = Number(minorBig);
  return Number.isSafeInteger(minorNum) && minorNum >= 0 ? minorNum : null;
}

/** Validates that a dynamic slip URL uses an explicit http/https protocol or safe relative path. */
export function isSafeSettlementHttpUrl(rawUrl?: string | null): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('..') && !/[\s"'<>\\]/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Formats ISO date or YYYY-MM-DD business date to readable string without UTC day-shift. */
export function adminAccountsDailySettlementFormatDate(dateStr: string, locale = 'en-IN'): string {
  if (!dateStr) return '—';
  try {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    const d = dateOnly
      ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
      : new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(d);
  } catch {
    return dateStr;
  }
}

export function subtractIsoCalendarDays(isoDate: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!m) return isoDate;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const formatPaiseToRupees = adminAccountsDailySettlementFormatCurrency;
export const formatSettlementDate = adminAccountsDailySettlementFormatDate;
