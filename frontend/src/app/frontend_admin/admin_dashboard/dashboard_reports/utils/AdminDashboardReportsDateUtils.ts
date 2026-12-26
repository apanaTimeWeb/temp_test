// RESPONSIBILITY: Locale-aware chart x-axis month label formatter for dashboard_reports.
const ENGLISH_SHORT_MONTH_INDEX: Readonly<Record<string, number>> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
  apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
  aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9,
  nov: 10, november: 10, dec: 11, december: 11,
};

function resolveReportsLocale(locale?: string): string {
  return locale === 'hi' ? 'hi-IN' : locale === 'en' ? 'en-IN' : locale?.trim() || 'en-IN';
}

/** Formats chart x-axis month buckets (YYYY-MM, YYYY-MM-DD, or English month names) with Intl.DateTimeFormat. */
export function formatAdminDashboardReportsMonthLabel(rawMonth: string, locale: string): string | null {
  const trimmed = rawMonth.trim();
  if (!trimmed) return null;
  const resolvedLocale = resolveReportsLocale(locale);
  const isoMatch = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const monthIdx = Number(isoMatch[2]) - 1;
    if (monthIdx >= 0 && monthIdx <= 11) {
      return new Intl.DateTimeFormat(resolvedLocale, { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(
        new Date(Date.UTC(year, monthIdx, 1)),
      );
    }
  }
  const shortIdx = ENGLISH_SHORT_MONTH_INDEX[trimmed.toLowerCase()];
  if (shortIdx !== undefined) {
    return new Intl.DateTimeFormat(resolvedLocale, { month: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2026, shortIdx, 1)),
    );
  }
  return null;
}
