// RESPONSIBILITY: Pure tenant-TZ shift-time matching and liveShift builder for dashboard overview (Rule 89, Rule 75).
// FLOW: manager-dashboard-overview.repository.ts -> manager-dashboard-overview-shift.helper.ts -> liveShift

import type { OverviewShiftRow } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types.js';

const MINUTES_PER_DAY = 24 * 60;
const TWELVE_HOUR_OFFSET = 12;
const TIME_RE = /^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*([ap]m))?$/i;

export function parseClockToMinutes(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const match = TIME_RE.exec(raw.trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toLowerCase();
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes < 0 || minutes > 59) return null;
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'pm' && hours !== TWELVE_HOUR_OFFSET) hours += TWELVE_HOUR_OFFSET;
    if (meridiem === 'am' && hours === TWELVE_HOUR_OFFSET) hours = 0;
  } else if (hours < 0 || hours > 23) {
    return null;
  }
  return hours * 60 + minutes;
}

export function isShiftActiveAt(startMin: number, endMin: number, nowMin: number): boolean {
  if (startMin === endMin) return true;
  if (startMin < endMin) return nowMin >= startMin && nowMin < endMin;
  return nowMin >= startMin || nowMin < endMin;
}

export function formatShiftTimeRemaining(endMin: number, nowMin: number): string {
  const diff = (endMin - nowMin + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  if (diff <= 1) return 'Ends soon';
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hours > 0 && mins > 0) return `Ends in ${hours}h ${mins}m`;
  if (hours > 0) return `Ends in ${hours}h`;
  return `Ends in ${mins}m`;
}

export function selectActiveShift(
  shifts: readonly OverviewShiftRow[],
  currentTimeHHMM?: string,
): { readonly shift: OverviewShiftRow; readonly timeRemaining: string } | null {
  if (shifts.length === 0) return null;
  const nowMin = parseClockToMinutes(currentTimeHHMM);
  if (nowMin === null) return null;
  for (const shift of shifts) {
    const startMin = parseClockToMinutes(shift.start_time);
    const endMin = parseClockToMinutes(shift.end_time);
    if (startMin === null || endMin === null) continue;
    if (isShiftActiveAt(startMin, endMin, nowMin)) {
      return { shift, timeRemaining: formatShiftTimeRemaining(endMin, nowMin) };
    }
  }
  return null;
}

export function buildOverviewLiveShift(
  shiftRows: readonly OverviewShiftRow[],
  occupiedSeats: number,
  totalSeats: number,
  overstayCount: number,
  currentTimeHHMM?: string,
) {
  if (totalSeats <= 0) return undefined;
  const matched = selectActiveShift(shiftRows, currentTimeHHMM);
  if (!matched) return undefined;
  return {
    currentShiftName: matched.shift.name,
    shiftTiming: `${matched.shift.start_time} - ${matched.shift.end_time}`,
    timeRemaining: matched.timeRemaining,
    activeOccupancy: occupiedSeats,
    totalCapacity: totalSeats,
    overstayCount,
  };
}
