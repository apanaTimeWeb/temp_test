// RESPONSIBILITY: Canonical validation and formatting helpers for branch workingHours & weeklyHolidays (12h/24h/24x7, weekday list).
// FLOW: Branch DTOs & commands.domain.ts -> isValidWorkingHours / isValidWeeklyHolidays

const WEEKDAY_MAP: Readonly<Record<string, string>> = {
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

function toMinutes12h(hourRaw: string, minuteRaw: string, meridiemRaw: string): number {
  const hour = Number(hourRaw) % 12;
  const meridiem = meridiemRaw.toUpperCase() === 'PM' ? 12 : 0;
  return (hour + meridiem) * 60 + Number(minuteRaw);
}

/**
 * Validates branch working hours string: accepts 24x7/24/7, 12-hour range (06:00 AM - 10:00 PM),
 * or 24-hour range (06:00 - 22:00). Rejects freeform text or identical start/end times.
 */
export function isValidBranchWorkingHours(raw: string): boolean {
  const value = raw.trim();
  if (!value || value.length > 80) return false;
  if (ALL_DAY_PATTERN.test(value)) return true;

  const m12 = value.match(TWELVE_HOUR_RANGE_PATTERN);
  if (m12) {
    const start = toMinutes12h(m12[1], m12[2], m12[3]);
    const end = toMinutes12h(m12[4], m12[5], m12[6]);
    return start !== end;
  }

  const m24 = value.match(TWENTY_FOUR_HOUR_RANGE_PATTERN);
  if (m24) {
    const start = Number(m24[1]) * 60 + Number(m24[2]);
    const end = Number(m24[3]) * 60 + Number(m24[4]);
    return start !== end;
  }

  return false;
}

/**
 * Validates weekly holidays string: accepts empty, None/Open All Days, or 1–6 unique weekday names.
 * Rejects freeform text, duplicate days, or marking all 7 days as holidays.
 */
export function isValidBranchWeeklyHolidays(raw: string): boolean {
  const value = raw.trim();
  if (!value) return true;
  if (/^(none|no\s+weekly\s+holidays?|open\s+all\s+days)$/i.test(value)) return true;
  if (value.length > 80) return false;

  const tokens = value.split(',').map((part) => part.trim()).filter(Boolean);
  if (tokens.length === 0 || tokens.length >= 7) return false;

  const seen = new Set<string>();
  for (const token of tokens) {
    const canonical = WEEKDAY_MAP[token.toLowerCase()];
    if (!canonical || seen.has(canonical)) return false;
    seen.add(canonical);
  }
  return true;
}
