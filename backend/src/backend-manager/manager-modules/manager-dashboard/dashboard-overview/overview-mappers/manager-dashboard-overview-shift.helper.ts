// RESPONSIBILITY: Pure tenant-TZ shift-time matching and overview metrics/liveShift builders (Rule 89, Rule 75).
// FLOW: manager-dashboard-overview.repository.ts -> manager-dashboard-overview-shift.helper.ts -> domain slice

import { parseSafeMinorInt } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview.mapper.js';

import type {
  OverviewCountsRow,
  OverviewDateRange,
  OverviewShiftRow,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types.js';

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

export function computeInclusiveDays(startDate: string, endDate: string): number {
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return 1;
  return Math.max(1, Math.floor((endMs - startMs) / 86_400_000) + 1);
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

export function buildOverviewMetricsSlice(counts: OverviewCountsRow, range: OverviewDateRange, includeCashDrawer: boolean) {
  const totalMembers = Number(counts.total_members ?? 0);
  const allMembers = counts.all_members_count !== undefined ? Number(counts.all_members_count) : totalMembers;
  const membersTrend = allMembers > totalMembers ? `${totalMembers} active · ${allMembers} total` : `${totalMembers} active`;
  const todayAttendance = Number(counts.today_attendance ?? 0);
  const newEnquiriesToday = Number(counts.new_enquiries_today ?? 0);
  const totalSeats = Number(counts.total_seats ?? 0);
  const occupiedSeats = Number(counts.occupied_seats ?? 0);
  const openEnquiriesCount = Number(counts.open_enquiries_count ?? 0);
  const newEnquiriesUnactionedCount = counts.new_enquiries_unactioned_count !== undefined
    ? Number(counts.new_enquiries_unactioned_count)
    : openEnquiriesCount;
  const paymentPromisesCount = Number(counts.payment_promises_count ?? 0);
  const rangeDays = computeInclusiveDays(range.startDate, range.endDate);
  const attendanceDenom = totalMembers * rangeDays;
  const capacityPct = attendanceDenom > 0 ? Math.min(100, Math.round((todayAttendance / attendanceDenom) * 100)) : 0;
  const seatOccPct = totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0;
  const cashMinor = includeCashDrawer ? parseSafeMinorInt(counts.cash_minor_text, 'cashInDrawerMinor') : 0;
  const digitalMinor = includeCashDrawer ? parseSafeMinorInt(counts.digital_minor_text, 'digitalCollectionsMinor') : 0;
  const currencyTotals = includeCashDrawer && counts.currency_totals?.length
    ? counts.currency_totals.map((row) => {
        const cash = parseSafeMinorInt(row.cash_minor_text, 'cashInDrawerMinor');
        const digital = parseSafeMinorInt(row.digital_minor_text, 'digitalCollectionsMinor');
        return { currency: row.currency, cashInDrawerMinor: cash, digitalCollectionsMinor: digital, totalCollectionsMinor: cash + digital };
      })
    : undefined;
  return {
    kpiData: [
      { title: 'Total Members', value: totalMembers, trend: membersTrend, icon: 'Users' as const },
      { title: rangeDays > 1 ? 'Period Attendance' : 'Today Attendance', value: todayAttendance, trend: rangeDays > 1 ? `${capacityPct}% avg daily` : `${capacityPct}% capacity`, icon: 'CalendarCheck' as const },
      { title: 'New Inquiries', value: newEnquiriesToday, trend: `${openEnquiriesCount} open`, icon: 'Phone' as const },
      { title: 'Seats Occupied', value: `${occupiedSeats}/${totalSeats}`, trend: `${seatOccPct}% occupied`, icon: 'Armchair' as const },
    ],
    actionItems: [
      { title: 'Fees due today' as const, count: String(Number(counts.fees_due_count ?? 0)) },
      { title: 'Renewals due' as const, count: String(Number(counts.renewals_due_count ?? 0)) },
      { title: 'New enquiries' as const, count: String(newEnquiriesUnactionedCount) },
      ...(paymentPromisesCount > 0 ? [{ title: 'Payment promises' as const, count: String(paymentPromisesCount) }] : []),
    ],
    operationalAlerts: {
      dropoutRiskCount: Number(counts.dropout_risk_count ?? 0),
      facilityTicketsCount: Number(counts.facility_tickets_count ?? 0),
      hotLeadsCount: openEnquiriesCount,
    },
    ...(includeCashDrawer
      ? { cashDrawer: { cashInDrawerMinor: cashMinor, digitalCollectionsMinor: digitalMinor, totalCollectionsMinor: cashMinor + digitalMinor, currency: counts.currency ?? currencyTotals?.[0]?.currency ?? 'INR', ...(currencyTotals ? { currencyTotals } : {}), settlementStatus: counts.settlement_verified ? ('verified' as const) : ('pending' as const) } }
      : {}),
  };
}
