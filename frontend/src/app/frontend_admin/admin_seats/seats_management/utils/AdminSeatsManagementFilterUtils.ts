/** Returns true when a canonical filter matches the value or selects the all-values option. */
export function matchesAdminSeatsFilter(
  actualValue: string,
  selectedValue: string,
  allValue = 'all',
): boolean {
  return selectedValue === allValue || actualValue === selectedValue;
}

/** Returns local calendar YYYY-MM-DD without UTC date drift. */
export function toLocalCalendarIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
