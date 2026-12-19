// RESPONSIBILITY: HTML escaping and date-range helpers for accounts_expenses filters and exports.

export type AdminExpenseTimeRange = 'all' | 'today' | 'this_week' | 'this_month' | 'last_month' | 'custom';

export function escapeExpenseHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function getExpenseTimeRangeLabel(timeRange: AdminExpenseTimeRange): string {
  switch (timeRange) {
    case 'today': return 'Today';
    case 'this_week': return 'This Week';
    case 'this_month': return 'This Month';
    case 'last_month': return 'Last Month';
    case 'custom': return 'Custom Range';
    default: return 'All Time';
  }
}

function formatLocalIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function resolveExpenseTimeRangeDates(
  timeRange: AdminExpenseTimeRange,
  customStartDate?: string,
  customEndDate?: string,
): { startDate?: string; endDate?: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (timeRange === 'today') {
    const iso = formatLocalIsoDate(today);
    return { startDate: iso, endDate: iso };
  }
  if (timeRange === 'this_week') {
    const ws = new Date(today);
    ws.setDate(today.getDate() - today.getDay());
    return { startDate: formatLocalIsoDate(ws), endDate: formatLocalIsoDate(today) };
  }
  if (timeRange === 'this_month') {
    const ms = new Date(today.getFullYear(), today.getMonth(), 1);
    return { startDate: formatLocalIsoDate(ms), endDate: formatLocalIsoDate(today) };
  }
  if (timeRange === 'last_month') {
    const lms = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lme = new Date(today.getFullYear(), today.getMonth(), 0);
    return { startDate: formatLocalIsoDate(lms), endDate: formatLocalIsoDate(lme) };
  }
  if (timeRange === 'custom') {
    return {
      startDate: customStartDate && /^\d{4}-\d{2}-\d{2}$/.test(customStartDate) ? customStartDate : undefined,
      endDate: customEndDate && /^\d{4}-\d{2}-\d{2}$/.test(customEndDate) ? customEndDate : undefined,
    };
  }
  return {};
}
