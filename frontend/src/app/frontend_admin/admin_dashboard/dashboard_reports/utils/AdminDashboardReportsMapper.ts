// RESPONSIBILITY: Map raw backend analytics report records into typed dashboard_reports dataset structures.
import type {
  AdminDashboardReportsAnalyticsDataset,
  AdminDashboardReportsAnalyticsOccupancyItemToken,
  AdminDashboardReportsAnalyticsRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { displayValue } from '@/lib/display_value';

const OCCUPANCY_TOKENS: readonly AdminDashboardReportsAnalyticsOccupancyItemToken[] = [
  'chart-primary',
  'chart-success',
  'chart-warning',
  'chart-info',
  'chart-danger',
  'chart-secondary',
];

export function mapAdminDashboardReportRecordToDataset(
  record: Record<string, unknown>,
  range: AdminDashboardReportsAnalyticsRange,
): AdminDashboardReportsAnalyticsDataset {
  const totalRevenueMinor = Number(record.totalRevenueMinor ?? 0);
  const totalExpenseMinor = Number(record.totalExpenseMinor ?? 0);
  const netProfitMinor = Number(record.netProfitMinor ?? totalRevenueMinor - totalExpenseMinor);
  const currencyCode = typeof record.currencyCode === 'string' ? record.currencyCode : 'INR';

  const rawBranchSummary = Array.isArray(record.branchSummary)
    ? (record.branchSummary as Array<Record<string, unknown>>)
    : [];
  const totalActiveStudents = rawBranchSummary.reduce((sum, b) => sum + Number(b.activeMembers ?? 0), 0);

  const branchSummary = rawBranchSummary.map((b) => {
    const totalSeats = Number(b.totalSeats ?? 0);
    const occupiedSeats = Number(b.occupiedSeats ?? 0);
    return {
      branch: displayValue(typeof b.branchName === 'string' ? b.branchName : null),
      revenueMinor: Number(b.revenueMinor ?? 0),
      expenseMinor: Number(b.expenseMinor ?? 0),
      students: Number(b.activeMembers ?? 0),
      occupancy: totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0,
    };
  });

  const rawShiftOcc = Array.isArray(record.shiftOccupancy)
    ? (record.shiftOccupancy as Array<Record<string, unknown>>)
    : [];
  const shiftOccupancy = rawShiftOcc.map((s, idx) => ({
    name: String(s.shiftName ?? `Shift ${idx + 1}`),
    value: Number(s.occupancyPct ?? 0),
    token: OCCUPANCY_TOKENS[idx % OCCUPANCY_TOKENS.length] ?? 'chart-primary',
  }));

  const rawMonthly = Array.isArray(record.monthlySeries)
    ? (record.monthlySeries as Array<Record<string, unknown>>)
    : [];
  const incomeVsExpensePoints = rawMonthly.map((m) => ({
    month: String(m.month ?? ''),
    incomeMinor: Number(m.revenueMinor ?? 0),
    expenseMinor: Number(m.expenseMinor ?? 0),
  }));
  const revenueTrendPoints = rawMonthly.map((m) => ({
    month: String(m.month ?? ''),
    revenueMinor: Number(m.revenueMinor ?? 0),
  }));
  const studentGrowthPoints = rawMonthly.map((m) => ({
    month: String(m.month ?? ''),
    joined: Number(m.newMembers ?? 0),
    exited: Number(m.exitedMembers ?? 0),
  }));

  const revenueLabel =
    range === 'thisYear'
      ? 'Total Revenue This Year'
      : range === 'last3Months'
        ? 'Total Revenue (3 Months)'
        : 'Total Revenue This Month';

  return {
    currencyCode,
    kpis: [
      { label: revenueLabel, amountMinor: Number.isFinite(totalRevenueMinor) ? totalRevenueMinor : 0, count: null, trend: { value: '', up: true }, sub: 'Gross fees collected', valueKind: 'currency' },
      { label: 'Total Expenses', amountMinor: Number.isFinite(totalExpenseMinor) ? totalExpenseMinor : 0, count: null, trend: { value: '', up: false }, sub: 'Rent + Utilities + Staff', valueKind: 'currency' },
      { label: 'Net Profit', amountMinor: Number.isFinite(netProfitMinor) ? netProfitMinor : 0, count: null, trend: { value: '', up: netProfitMinor >= 0 }, sub: 'Revenue minus expenses', valueKind: 'currency' },
      { label: 'Active Students', amountMinor: null, count: totalActiveStudents, trend: { value: '', up: true }, sub: 'Currently enrolled', valueKind: 'count' },
    ],
    incomeVsExpense: { thisMonth: range === 'thisMonth' ? incomeVsExpensePoints : [], last3Months: range === 'last3Months' ? incomeVsExpensePoints : [], thisYear: range === 'thisYear' ? incomeVsExpensePoints : [] },
    shiftOccupancy,
    revenueTrend: { thisMonth: range === 'thisMonth' ? revenueTrendPoints : [], last3Months: range === 'last3Months' ? revenueTrendPoints : [], thisYear: range === 'thisYear' ? revenueTrendPoints : [] },
    studentGrowth: { thisMonth: range === 'thisMonth' ? studentGrowthPoints : [], last3Months: range === 'last3Months' ? studentGrowthPoints : [], thisYear: range === 'thisYear' ? studentGrowthPoints : [] },
    branchSummary,
  };
}
