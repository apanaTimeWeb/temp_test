/** Normalize and validate an ISO-4217 currency code; falls back to INR on invalid values. */
export function resolveSafeExpenseCurrency(currency?: string | null): string {
  const code = String(currency ?? '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) return 'INR';
  try {
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: code });
    return code;
  } catch {
    return 'INR';
  }
}

/** Return the ISO minor-unit fraction digits for a currency code. */
export function getExpenseCurrencyFractionDigits(currency = 'INR', locale = 'en-IN'): number {
  const safeCurrency = resolveSafeExpenseCurrency(currency);
  const resolvedLocale = locale === 'en' ? 'en-IN' : locale === 'hi' ? 'hi-IN' : locale;
  return new Intl.NumberFormat(resolvedLocale, { style: 'currency', currency: safeCurrency }).resolvedOptions().maximumFractionDigits ?? 2;
}

/** Parse a backend minor-unit integer safely via BigInt without silent >2^53 float corruption. */
export function parseSafeExpenseMinor(raw: unknown): number | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || !Number.isSafeInteger(raw) || raw <= 0) return null;
    return raw;
  }
  if (typeof raw === 'bigint') {
    if (raw <= 0n || raw > BigInt(Number.MAX_SAFE_INTEGER)) return null;
    return Number(raw);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const big = BigInt(trimmed);
    if (big <= 0n || big > BigInt(Number.MAX_SAFE_INTEGER)) return null;
    return Number(big);
  }
  return null;
}

/** Convert integer minor units to the major currency unit using ISO currency precision. */
export function adminAccountingMinorToMajor(minorUnits: number, currency = 'INR', locale = 'en-IN'): number {
  const safeCurrency = resolveSafeExpenseCurrency(currency);
  const safeMinorUnits = Number.isFinite(minorUnits) ? Math.trunc(minorUnits) : 0;
  const fractionDigits = getExpenseCurrencyFractionDigits(safeCurrency, locale);
  return safeMinorUnits / (10 ** fractionDigits);
}

/** Format a minor-unit amount using the active UI locale and currency code. */
export function formatAdminAccountingCurrency(minorUnits: number, locale = 'en-IN', currency = 'INR'): string {
  const resolvedLocale = locale === 'en' ? 'en-IN' : locale === 'hi' ? 'hi-IN' : locale;
  const safeCurrency = resolveSafeExpenseCurrency(currency);
  const fractionDigits = getExpenseCurrencyFractionDigits(safeCurrency, resolvedLocale);
  return new Intl.NumberFormat(resolvedLocale, {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(adminAccountingMinorToMajor(minorUnits, safeCurrency, resolvedLocale));
}

/** Convert a user-entered major-unit value to integer minor units using string-safe half-up rounding. */
export function toAdminAccountingMinorUnits(majorUnits: number | string, currency = 'INR', locale = 'en-IN'): number {
  const numeric = typeof majorUnits === 'string' ? Number(majorUnits.trim()) : majorUnits;
  if (!Number.isFinite(numeric)) return 0;
  const fractionDigits = getExpenseCurrencyFractionDigits(currency, locale);
  const raw = typeof majorUnits === 'string' ? majorUnits.trim() : String(numeric);
  const isNegative = raw.startsWith('-');
  const unsigned = raw.replace(/^[+-]/, '');
  if (!/^\d+(?:\.\d+)?$/.test(unsigned)) {
    const scale = 10 ** fractionDigits;
    return Math.round(numeric * scale);
  }
  const [intPart = '0', fracPart = ''] = unsigned.split('.');
  const padded = fracPart.padEnd(fractionDigits + 1, '0');
  const mainDigits = intPart + padded.slice(0, fractionDigits);
  const roundDigit = Number(padded[fractionDigits] ?? '0');
  let minor = BigInt(mainDigits || '0');
  if (roundDigit >= 5) minor += 1n;
  const signed = isNegative ? -minor : minor;
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  if (signed > maxSafe || signed < -maxSafe) return 0;
  return Number(signed);
}

/** Group minor-unit totals by currency code so mixed currencies are never summed together. */
export function formatGroupedExpenseTotals(
  rows: ReadonlyArray<{ amount: number; currency?: string }>,
  locale = 'en-IN',
  defaultCurrency = 'INR',
): string {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const code = resolveSafeExpenseCurrency(row.currency);
    totals.set(code, (totals.get(code) ?? 0) + (Number.isFinite(row.amount) ? row.amount : 0));
  }
  if (totals.size === 0) return formatAdminAccountingCurrency(0, locale, resolveSafeExpenseCurrency(defaultCurrency));
  return Array.from(totals.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, amount]) => formatAdminAccountingCurrency(amount, locale, code))
    .join(' · ');
}

/** Validates that a dynamic receipt/quotation URL uses an explicit http/https protocol (prevents javascript: XSS). */
export function isSafeExpenseHttpUrl(rawUrl?: string | null): boolean {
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
