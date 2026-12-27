// RESPONSIBILITY: Pure overview KPI, action-item, operational-alert, and multi-currency drawer slice builders (Rule 75, Rule 89).
// FLOW: manager-dashboard-overview.repository.ts -> manager-dashboard-overview-metrics.helper.ts -> domain slice

import { parseSafeMinorInt } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview.mapper.js';

import type {
  OverviewCountsRow,
  OverviewDateRange,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types.js';

const MS_PER_DAY = 86_400_000;
const MAX_PCT = 100;

export function computeInclusiveDays(startDate: string, endDate: string): number {
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return 1;
  return Math.max(1, Math.floor((endMs - startMs) / MS_PER_DAY) + 1);
}

export function buildOverviewMetricsSlice(
  counts: OverviewCountsRow,
  range: OverviewDateRange,
  includeCashDrawer: boolean,
) {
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
  const capacityPct = attendanceDenom > 0 ? Math.min(MAX_PCT, Math.round((todayAttendance / attendanceDenom) * MAX_PCT)) : 0;
  const seatOccPct = totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * MAX_PCT) : 0;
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
      ? {
          cashDrawer: {
            cashInDrawerMinor: cashMinor,
            digitalCollectionsMinor: digitalMinor,
            totalCollectionsMinor: cashMinor + digitalMinor,
            currency: counts.currency ?? currencyTotals?.[0]?.currency ?? 'INR',
            ...(currencyTotals ? { currencyTotals } : {}),
            settlementStatus: counts.settlement_verified ? ('verified' as const) : ('pending' as const),
          },
        }
      : {}),
  };
}
