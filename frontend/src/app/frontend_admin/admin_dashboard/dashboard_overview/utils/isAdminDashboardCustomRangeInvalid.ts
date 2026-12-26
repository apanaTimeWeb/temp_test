/** Validate the inclusive calendar window before either dashboard query can run. */
export function isAdminDashboardCustomRangeInvalid(range: string, start?: string, end?: string): boolean {
  if (range !== 'custom') return false;
  return !isCalendarDate(start) || !isCalendarDate(end) || start > end;
}

function isCalendarDate(value?: string): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
