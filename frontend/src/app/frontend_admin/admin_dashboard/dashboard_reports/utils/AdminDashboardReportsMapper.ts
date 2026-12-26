// RESPONSIBILITY: Map raw backend analytics report records into typed dashboard_reports dataset structures with safe minor-unit integers.
import type {
  AdminDashboardReportsAnalyticsDataset,
  AdminDashboardReportsAnalyticsOccupancyItemToken,
  AdminDashboardReportsAnalyticsRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { displayValue } from '@/lib/display_value';

const OCCUPANCY_TOKENS: readonly AdminDashboardReportsAnalyticsOccupancyItemToken[] = [
  'chart-primary', 'chart-success', 'chart-warning', 'chart-info', 'chart-danger', 'chart-secondary',
];

function toSafeInt(value: unknown): number {
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) {
    const big = BigInt(value.trim());
    const max = BigInt(Number.MAX_SAFE_INTEGER);
    const min = BigInt(Number.MIN_SAFE_INTEGER);
    return Number(big > max ? max : big < min ? min : big);
  }
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return 0;
  const rounded = Math.round(num);
  if (rounded > Number.MAX_SAFE_INTEGER) return Number.MAX_SAFE_INTEGER;
  if (rounded < Number.MIN_SAFE_INTEGER) return Number.MIN_SAFE_INTEGER;
  return rounded;
}

function normalizeCurrencyCode(raw: unknown): string {
  if (typeof raw !== 'string') return 'INR';
  const upper = raw.trim().toUpperCase();
  return /^[A-Z]{3}$/.test(upper) ? upper : 'INR';
}

export function mapAdminDashboardReportRecordToDataset(
  record: Record<string, unknown>,
  range: AdminDashboardReportsAnalyticsRange,
): AdminDashboardReportsAnalyticsDataset {
  const totalRevenueMinor = toSafeInt(record.totalRevenueMinor);
  const totalExpenseMinor = toSafeInt(record.totalExpenseMinor);
  const totalRefundMinor = toSafeInt(record.totalRefundMinor);
  const netProfitMinor =
    record.netProfitMinor !== undefined
      ? toSafeInt(record.netProfitMinor)
      : totalRevenueMinor - totalExpenseMinor - totalRefundMinor;
  const currencyCode = normalizeCurrencyCode(record.currencyCode);

  const rawBranchSummary = Array.isArray(record.branchSummary)
    ? (record.branchSummary as Array<Record<string, unknown>>)
    : [];
  const totalActiveStudents =
    typeof record.totalActiveMembers === 'number' && Number.isFinite(record.totalActiveMembers)
      ? Math.max(0, Math.trunc(record.totalActiveMembers))
      : rawBranchSummary.reduce((sum, b) => sum + toSafeInt(b.activeMembers), 0);

  const branchSummary = rawBranchSummary.map((b) => {
    const totalSeats = toSafeInt(b.totalSeats);
    const occupiedSeats = toSafeInt(b.occupiedSeats);
    return {
      branchId: typeof b.branchId === 'string' && b.branchId.trim() ? b.branchId : undefined,
      branch: displayValue(typeof b.branchName === 'string' ? b.branchName : null),
      revenueMinor: toSafeInt(b.revenueMinor),
      expenseMinor: toSafeInt(b.expenseMinor),
      refundMinor: toSafeInt(b.refundMinor),
      students: toSafeInt(b.activeMembers),
      occupancy: totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0,
    };
  });

  const rawShiftOcc = Array.isArray(record.shiftOccupancy)
    ? (record.shiftOccupancy as Array<Record<string, unknown>>)
    : [];
  const shiftOccupancy = rawShiftOcc.map((s, idx) => ({
    name: displayValue(typeof s.shiftName === 'string' ? s.shiftName : null, `Shift ${idx + 1}`),
    value: toSafeInt(s.occupancyPct),
    token: OCCUPANCY_TOKENS[idx % OCCUPANCY_TOKENS.length] ?? 'chart-primary',
  }));

  const rawMonthly = Array.isArray(record.monthlySeries)
    ? (record.monthlySeries as Array<Record<string, unknown>>)
    : [];
  const incomeVsExpensePoints = rawMonthly.map((m) => ({
    month: String(m.month ?? ''), incomeMinor: toSafeInt(m.revenueMinor), expenseMinor: toSafeInt(m.expenseMinor), refundMinor: toSafeInt(m.refundMinor),
  }));
  const revenueTrendPoints = rawMonthly.map((m) => ({
    month: String(m.month ?? ''),
    revenueMinor: toSafeInt(m.revenueMinor),
  }));
  const studentGrowthPoints = rawMonthly.map((m) => ({
    month: String(m.month ?? ''),
    joined: toSafeInt(m.newMembers),
    exited: toSafeInt(m.exitedMembers),
  }));

  const revenueLabel =
    range === 'thisYear'
      ? 'Total Revenue This Year'
      : range === 'last3Months'
        ? 'Total Revenue (3 Months)'
        : 'Total Revenue This Month';

  return {
    currencyCode,
    totalRefundMinor,
    kpis: [
      { label: revenueLabel, amountMinor: totalRevenueMinor, count: null, trend: { value: '', up: true }, sub: 'Gross fees collected', valueKind: 'currency' },
      { label: 'Total Expenses', amountMinor: totalExpenseMinor, count: null, trend: { value: '', up: false }, sub: 'Rent + Utilities + Staff', valueKind: 'currency' },
      { label: 'Net Profit', amountMinor: netProfitMinor, count: null, trend: { value: '', up: netProfitMinor >= 0 }, sub: 'Revenue minus expenses', valueKind: 'currency' },
      { label: 'Active Students', amountMinor: null, count: totalActiveStudents, trend: { value: '', up: true }, sub: 'Currently enrolled', valueKind: 'count' },
    ],
    incomeVsExpense: { thisMonth: range === 'thisMonth' ? incomeVsExpensePoints : [], last3Months: range === 'last3Months' ? incomeVsExpensePoints : [], thisYear: range === 'thisYear' ? incomeVsExpensePoints : [] },
    shiftOccupancy,
    revenueTrend: { thisMonth: range === 'thisMonth' ? revenueTrendPoints : [], last3Months: range === 'last3Months' ? revenueTrendPoints : [], thisYear: range === 'thisYear' ? revenueTrendPoints : [] },
    studentGrowth: { thisMonth: range === 'thisMonth' ? studentGrowthPoints : [], last3Months: range === 'last3Months' ? studentGrowthPoints : [], thisYear: range === 'thisYear' ? studentGrowthPoints : [] },
    branchSummary,
  };
}
