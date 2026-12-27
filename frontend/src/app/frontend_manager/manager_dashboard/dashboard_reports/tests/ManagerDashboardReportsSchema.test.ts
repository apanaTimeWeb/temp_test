import { MANAGER_REPORTS_EMPTY_FIXTURE,MANAGER_REPORTS_POPULATED_FIXTURE } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/mocks/manager_dashboard_reports_fixtures/ManagerDashboardReportsFixtures';
import { managerReportsSchema } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/schemas/ManagerDashboardReportsSchema';
import { describe,expect,it } from 'vitest';

const completeEmptyReport = {
  kpiCards: [], occupancyData: [], growthData: [], attendanceData: [], absenteesChartData: [],
  complaintsData: [], absenteeRows: [], conversionRows: [], seatRows: [], lockerRows: [], maintenanceRows: [],
};

describe('managerReportsSchema', () => {
  it('accepts the complete empty response contract', () => {
    expect(managerReportsSchema.parse(completeEmptyReport)).toEqual(completeEmptyReport);
    expect(managerReportsSchema.parse(MANAGER_REPORTS_EMPTY_FIXTURE)).toEqual(MANAGER_REPORTS_EMPTY_FIXTURE);
  });
  it('accepts populated synthetic fixtures with every KPI, chart, and table collection represented', () => {
    const parsed = managerReportsSchema.parse(MANAGER_REPORTS_POPULATED_FIXTURE);
    expect(parsed.kpiCards).toHaveLength(4);
    expect(parsed.occupancyData.length).toBeGreaterThan(0);
    expect(parsed.growthData.length).toBeGreaterThan(0);
    expect(parsed.attendanceData.length).toBeGreaterThan(0);
    expect(parsed.absenteesChartData.length).toBeGreaterThan(0);
    expect(parsed.complaintsData.length).toBeGreaterThan(0);
    expect(parsed.absenteeRows.length).toBeGreaterThan(0);
    expect(parsed.conversionRows.length).toBeGreaterThan(0);
    expect(parsed.seatRows.length).toBeGreaterThan(0);
    expect(parsed.lockerRows.length).toBeGreaterThan(0);
    expect(parsed.maintenanceRows.length).toBeGreaterThan(0);
    expect(parsed.shiftProfitabilityRows).toBeDefined();
    expect(parsed.shiftProfitabilityRows?.length).toBe(5);
    const morningShift = parsed.shiftProfitabilityRows?.find((s) => s.shift === 'Morning Shift');
    expect(morningShift?.grossRevenue).toBe(25200);
    const eveningShift = parsed.shiftProfitabilityRows?.find((s) => s.shift === 'Evening Shift');
    expect(eveningShift?.grossRevenue).toBe(32200);
    expect(parsed.kpiCards.every((card) => card.trend === 'Synthetic sample')).toBe(true);
  });
  it('rejects responses with missing required report collections', () => {
    expect(managerReportsSchema.safeParse({}).success).toBe(false);
    expect(managerReportsSchema.safeParse({ ...completeEmptyReport, occupancyData: undefined }).success).toBe(false);
  });
  it('rejects invalid numeric values instead of coercing them to plausible values', () => {
    expect(managerReportsSchema.safeParse({ ...completeEmptyReport, occupancyData: [{ value: 'not-a-number' }] }).success).toBe(false);
    expect(managerReportsSchema.safeParse({ ...completeEmptyReport, attendanceData: [{ day: 'Mon', avg: Number.NaN }] }).success).toBe(false);
    expect(managerReportsSchema.safeParse({ ...completeEmptyReport, kpiCards: [{ title: 'Count', value: 'many', icon: 'Users' }] }).success).toBe(false);
  });
  it('rejects negative report counts, invalid percentages, and impossible locker totals', () => {
    expect(managerReportsSchema.safeParse({ ...completeEmptyReport, growthData: [{ date: '2026-01-01', joined: -1, exited: 0 }] }).success).toBe(false);
    expect(managerReportsSchema.safeParse({ ...completeEmptyReport, attendanceData: [{ day: 'Mon', avg: 101 }] }).success).toBe(false);
    expect(managerReportsSchema.safeParse({ ...completeEmptyReport, lockerRows: [{ type: 'Study', occupied: 11, total: 10, pct: '110%' }] }).success).toBe(false);
  });
  it('does not expose API-provided presentation classes in validated report data', () => {
    const result = managerReportsSchema.parse({ ...completeEmptyReport, kpiCards: [{ title: 'Count', value: 4, icon: 'Users', iconClass: 'bg-red-500' }] });
    expect(result.kpiCards[0]).not.toHaveProperty('iconClass');
  });
  it('accepts signed negative net revenue, nullable maintenance priority with status, and empty reported/lastPresent', () => {
    const parsed = managerReportsSchema.parse({
      ...completeEmptyReport,
      absenteeRows: [{ id: 'm-1', name: 'Asha', smartId: 'PENDING', shift: 'Morning', daysAbsent: 2, lastPresent: '' }],
      maintenanceRows: [{ id: 'mt-1', item: 'Chair', location: '', reported: '', status: 'PENDING', priority: null }],
      shiftProfitabilityRows: [{
        shift: 'Morning',
        timing: '06:00 - 12:00',
        studentsCount: 10,
        monthlyRate: 1000,
        monthlyRateMinor: 100000,
        grossRevenue: -500,
        grossRevenueMinor: -50000,
        currency: 'USD',
        collectionRate: '0%',
        marginRating: 'Moderate',
      }],
    });
    expect(parsed.shiftProfitabilityRows?.[0].grossRevenue).toBe(-500);
    expect(parsed.maintenanceRows[0].priority).toBeNull();
    expect(parsed.maintenanceRows[0].status).toBe('PENDING');
  });
  it('accepts null collectionRate and marginRating when denominator is zero with positive collections', () => {
    const parsed = managerReportsSchema.parse({
      ...completeEmptyReport,
      shiftProfitabilityRows: [{
        shift: 'Morning',
        timing: '06:00 - 12:00',
        studentsCount: 0,
        monthlyRate: 1200,
        monthlyRateMinor: 120000,
        grossRevenue: 500,
        grossRevenueMinor: 50000,
        currency: 'INR',
        collectionRate: null,
        marginRating: null,
      }],
    });
    expect(parsed.shiftProfitabilityRows?.[0].collectionRate).toBeNull();
    expect(parsed.shiftProfitabilityRows?.[0].marginRating).toBeNull();
  });
});
