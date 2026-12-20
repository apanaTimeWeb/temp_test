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
    ws.setDate(today.getDate() - today.getDay());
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
  const r = rowShift.toLowerCase();
  const f = shiftFilter.toLowerCase();
  return r === f || r.startsWith(`${f} `);
}

/** Convert integer minor units to the major currency unit using ISO currency precision. */
export function adminAccountingMinorToMajor(minorUnits: number, currency = 'INR', locale = 'en-IN'): number {
  const safeMinorUnits = Number.isFinite(minorUnits) ? Math.trunc(minorUnits) : 0;
  const fractionDigits = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  return safeMinorUnits / (10 ** fractionDigits);
}

/** Format a minor-unit amount using the active UI locale; defaults to the app's INR contract. */
export function formatAdminAccountingCurrency(minorUnits: number, locale = 'en-IN', currency = 'INR'): string {
  const resolvedLocale = locale === 'en' ? 'en-IN' : locale === 'hi' ? 'hi-IN' : locale;
  const fractionDigits = new Intl.NumberFormat(resolvedLocale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  return new Intl.NumberFormat(resolvedLocale, {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(adminAccountingMinorToMajor(minorUnits, currency, resolvedLocale));
}
