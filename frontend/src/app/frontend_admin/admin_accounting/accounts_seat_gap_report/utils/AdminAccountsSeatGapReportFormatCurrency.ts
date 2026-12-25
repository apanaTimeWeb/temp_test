/** Compute local YYYY-MM-DD bounds for the selected seat-gap time horizon. */
export function resolveSeatGapServerDateRange(
  timeRange: 'all' | 'today' | 'this_week' | 'this_month' | 'custom',
  customStartDate: string,
  customEndDate: string,
): { startDate?: string; endDate?: string } {
  const formatIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (timeRange === 'today') {
    const iso = formatIso(today);
    return { startDate: iso, endDate: iso };
  }
  if (timeRange === 'this_week') {
    const ws = new Date(today);
    const isoDayOffset = (today.getDay() + 6) % 7;
    ws.setDate(today.getDate() - isoDayOffset);
    return { startDate: formatIso(ws), endDate: formatIso(today) };
  }
  if (timeRange === 'this_month') {
    const ms = new Date(today.getFullYear(), today.getMonth(), 1);
    return { startDate: formatIso(ms), endDate: formatIso(today) };
  }
  if (timeRange === 'custom') {
    return {
      startDate: customStartDate && /^\d{4}-\d{2}-\d{2}$/.test(customStartDate) ? customStartDate : undefined,
      endDate: customEndDate && /^\d{4}-\d{2}-\d{2}$/.test(customEndDate) ? customEndDate : undefined,
    };
  }
  return {};
}

/** Check whether a row shift label matches the selected shift filter (mirrors backend prefix matching). */
export function matchesSeatGapShiftFilter(rowShift: string, shiftFilter: string): boolean {
  if (shiftFilter === 'all') return true;
  const r = rowShift.trim().toLowerCase().replace(/\s+shift$/i, '');
  const f = shiftFilter.trim().toLowerCase().replace(/\s+shift$/i, '');
  return r === f || r.startsWith(`${f} `);
}

export function resolveSafeCurrencyCode(currency?: string | null): string {
  const code = (currency ?? '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) return 'INR';
  try {
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: code });
    return code;
  } catch {
    return 'INR';
  }
}

/** Convert integer minor units to the major currency unit using ISO currency precision. */
export function adminAccountingMinorToMajor(minorUnits: number, currency = 'INR', locale = 'en-IN'): number {
  const safeMinorUnits = Number.isFinite(minorUnits) ? Math.trunc(minorUnits) : 0;
  const safeCurrency = resolveSafeCurrencyCode(currency);
  const fractionDigits = (() => {
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: safeCurrency }).resolvedOptions().maximumFractionDigits ?? 2;
    } catch {
      return 2;
    }
  })();
  return safeMinorUnits / (10 ** fractionDigits);
}

/** Format a minor-unit amount using the active UI locale; defaults to the app's INR contract. */
export function formatAdminAccountingCurrency(minorUnits: number, locale = 'en-IN', currency = 'INR'): string {
  const resolvedLocale = locale === 'en' ? 'en-IN' : locale === 'hi' ? 'hi-IN' : locale;
  const safeCurrency = resolveSafeCurrencyCode(currency);
  const fractionDigits = (() => {
    try {
      return new Intl.NumberFormat(resolvedLocale, { style: 'currency', currency: safeCurrency }).resolvedOptions().maximumFractionDigits ?? 2;
    } catch {
      return 2;
    }
  })();
  return new Intl.NumberFormat(resolvedLocale, {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(adminAccountingMinorToMajor(minorUnits, safeCurrency, resolvedLocale));
}

/** Group seat-gap revenue loss totals per currency so mixed currencies are never summed together. */
export function formatGroupedSeatGapLoss(
  rows: ReadonlyArray<{ revenueLoss: number; currency?: string }>,
  locale = 'en-IN',
  fallbackCurrency = 'INR',
): string {
  const safeFallback = resolveSafeCurrencyCode(fallbackCurrency);
  const totals = new Map<string, number>();
  for (const row of rows) {
    const code = resolveSafeCurrencyCode(row.currency ?? safeFallback);
    totals.set(code, (totals.get(code) ?? 0) + (Number.isFinite(row.revenueLoss) ? row.revenueLoss : 0));
  }
  if (totals.size === 0) return formatAdminAccountingCurrency(0, locale, safeFallback);
  return Array.from(totals.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, amount]) => formatAdminAccountingCurrency(amount, locale, code))
    .join(' · ');
}
