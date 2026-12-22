// RESPONSIBILITY: Format, parse, and validate structured branch workingHours & weeklyHolidays values (<= 120 lines).
// FLOW: ScheduleFields / Create & Edit modals / Zod schema -> superadmin_branches_overview_schedule_utils.ts

export const BRANCH_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export type BranchWeekday = (typeof BRANCH_WEEKDAYS)[number];

const WEEKDAY_LOOKUP: Readonly<Record<string, BranchWeekday>> = {
  mon: 'Monday',
  monday: 'Monday',
  tue: 'Tuesday',
  tues: 'Tuesday',
  tuesday: 'Tuesday',
  wed: 'Wednesday',
  wednesday: 'Wednesday',
  thu: 'Thursday',
  thur: 'Thursday',
  thurs: 'Thursday',
  thursday: 'Thursday',
  fri: 'Friday',
  friday: 'Friday',
  sat: 'Saturday',
  saturday: 'Saturday',
  sun: 'Sunday',
  sunday: 'Sunday',
};

const ALL_DAY_PATTERN = /^(24\s*[x×/]\s*7|24\s*hours?)$/i;
const TWELVE_HOUR_RANGE_PATTERN =
  /^(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)\s*[-–]\s*(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)$/i;
const TWENTY_FOUR_HOUR_RANGE_PATTERN =
  /^([01]?\d|2[0-3]):([0-5]\d)\s*[-–]\s*([01]?\d|2[0-3]):([0-5]\d)$/;

function to24h(hourRaw: string, minuteRaw: string, meridiemRaw: string): string {
  const h12 = Number(hourRaw) % 12;
  const h24 = meridiemRaw.toUpperCase() === 'PM' ? h12 + 12 : h12;
  return `${String(h24).padStart(2, '0')}:${minuteRaw}`;
}

export function formatTime24To12(time24: string): string {
  const m = time24.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (!m) return time24;
  const h24 = Number(m[1]);
  const meridiem = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${m[2]} ${meridiem}`;
}

export function parseWorkingHours(raw: string): { is24x7: boolean; start: string; end: string } {
  const value = raw.trim();
  if (ALL_DAY_PATTERN.test(value)) return { is24x7: true, start: '06:00', end: '22:00' };

  const m12 = value.match(TWELVE_HOUR_RANGE_PATTERN);
  if (m12) {
    return { is24x7: false, start: to24h(m12[1], m12[2], m12[3]), end: to24h(m12[4], m12[5], m12[6]) };
  }

  const m24 = value.match(TWENTY_FOUR_HOUR_RANGE_PATTERN);
  if (m24) {
    return {
      is24x7: false,
      start: `${String(Number(m24[1])).padStart(2, '0')}:${m24[2]}`,
      end: `${String(Number(m24[3])).padStart(2, '0')}:${m24[4]}`,
    };
  }

  return { is24x7: false, start: '06:00', end: '22:00' };
}

export function formatWorkingHoursRange(start24: string, end24: string, is24x7: boolean): string {
  if (is24x7) return '24x7';
  return `${formatTime24To12(start24)} - ${formatTime24To12(end24)}`;
}

export function isValidBranchWorkingHours(raw: string): boolean {
  const value = raw.trim();
  if (!value || value.length > 80) return false;
  if (ALL_DAY_PATTERN.test(value)) return true;

  const parsed12 = value.match(TWELVE_HOUR_RANGE_PATTERN);
  if (parsed12) return to24h(parsed12[1], parsed12[2], parsed12[3]) !== to24h(parsed12[4], parsed12[5], parsed12[6]);

  const parsed24 = value.match(TWENTY_FOUR_HOUR_RANGE_PATTERN);
  if (parsed24) {
    const start = `${String(Number(parsed24[1])).padStart(2, '0')}:${parsed24[2]}`;
    const end = `${String(Number(parsed24[3])).padStart(2, '0')}:${parsed24[4]}`;
    return start !== end;
  }
  return false;
}

export function parseWeeklyHolidays(raw: string): BranchWeekday[] {
  const value = raw.trim();
  if (!value || /^(none|no\s+weekly\s+holidays?|open\s+all\s+days)$/i.test(value)) return [];
  const seen = new Set<BranchWeekday>();
  for (const token of value.split(',').map((t) => t.trim()).filter(Boolean)) {
    const match = WEEKDAY_LOOKUP[token.toLowerCase()];
    if (match) seen.add(match);
  }
  return BRANCH_WEEKDAYS.filter((day) => seen.has(day));
}

export function formatWeeklyHolidays(days: readonly BranchWeekday[]): string {
  if (days.length === 0) return 'None';
  return BRANCH_WEEKDAYS.filter((d) => days.includes(d)).join(', ');
}

export function isValidBranchWeeklyHolidays(raw: string): boolean {
  const value = raw.trim();
  if (!value || /^(none|no\s+weekly\s+holidays?|open\s+all\s+days)$/i.test(value)) return true;
  if (value.length > 80) return false;
  const tokens = value.split(',').map((t) => t.trim()).filter(Boolean);
  if (tokens.length === 0 || tokens.length >= 7) return false;
  const seen = new Set<BranchWeekday>();
  for (const token of tokens) {
    const match = WEEKDAY_LOOKUP[token.toLowerCase()];
    if (!match || seen.has(match)) return false;
    seen.add(match);
  }
  return true;
}
