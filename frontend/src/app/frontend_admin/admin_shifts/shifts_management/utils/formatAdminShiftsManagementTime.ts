// RESPONSIBILITY: Format 24-hour HH:mm shift times into clear 12-hour AM/PM labels for UI display.

export function formatShiftTime12h(hhmm: string | null | undefined): string {
  if (!hhmm || typeof hhmm !== 'string') return '—';
  const trimmed = hhmm.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return trimmed;
  const rawHour = Number(match[1]);
  const minute = match[2];
  if (!Number.isInteger(rawHour) || rawHour < 0 || rawHour > 23) return trimmed;
  const period = rawHour >= 12 ? 'PM' : 'AM';
  const hour12 = rawHour % 12 === 0 ? 12 : rawHour % 12;
  return `${String(hour12).padStart(2, '0')}:${minute} ${period}`;
}
