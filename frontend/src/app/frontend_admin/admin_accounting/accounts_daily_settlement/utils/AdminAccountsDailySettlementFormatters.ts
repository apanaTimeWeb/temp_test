// utils/AdminAccountsDailySettlementFormatters.ts

const SUBUNIT_MAP: Record<string, { divisor: number; decimals: number }> = {
  JPY: { divisor: 1, decimals: 0 },
  KRW: { divisor: 1, decimals: 0 },
  VND: { divisor: 1, decimals: 0 },
  CLP: { divisor: 1, decimals: 0 },
  KWD: { divisor: 1000, decimals: 3 },
  BHD: { divisor: 1000, decimals: 3 },
  OMR: { divisor: 1000, decimals: 3 },
};

/**
 * Formats minor-unit integer amount to locale-aware currency display (Extended Rule 20).
 */
export function adminAccountsDailySettlementFormatCurrency(
  amountMinor: number,
  locale = 'en-IN',
  currencyCode = 'INR',
): string {
  const safeMinor = Number.isFinite(amountMinor) ? amountMinor : 0;
  const spec = SUBUNIT_MAP[currencyCode.toUpperCase()] ?? { divisor: 100, decimals: 2 };
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: spec.decimals,
    maximumFractionDigits: spec.decimals,
  }).format(safeMinor / spec.divisor);
}

/**
 * Validates that a dynamic slip URL uses an explicit http/https protocol (prevents javascript: XSS).
 */
export function isSafeSettlementHttpUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Formats ISO date or YYYY-MM-DD business date to readable string without UTC day-shift.
 */
export function adminAccountsDailySettlementFormatDate(dateStr: string, locale = 'en-IN'): string {
  if (!dateStr) return '—';
  try {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    const d = dateOnly
      ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
      : new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
}

export const formatPaiseToRupees = adminAccountsDailySettlementFormatCurrency;
export const formatSettlementDate = adminAccountsDailySettlementFormatDate;
