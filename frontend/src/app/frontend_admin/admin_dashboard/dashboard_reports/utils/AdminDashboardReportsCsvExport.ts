// RESPONSIBILITY: Localized full-snapshot CSV export builder with formula-injection neutralization.
import type {
  AdminDashboardReportsAnalyticsBranchSummary,
  AdminDashboardReportsAnalyticsDataset,
  AdminDashboardReportsAnalyticsRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import {
  adminDashboardReportsAnalyticsMinorToMajor,
  buildAdminDashboardReportsCsvFilename,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsFormatters';

export interface AdminReportsCsvLabels {
  colSection: string; colBranch: string; colMetric: string; colValue: string; colUnit: string;
  sectionKpi: string; sectionShift: string; sectionMonthly: string; sectionRevenueTrend: string;
  sectionStudentGrowth: string; sectionBranch: string; sectionRefunds: string;
  metricRevenue: string; metricExpenses: string; metricNetProfit: string; metricRefunds: string;
  metricIncome: string; metricStudents: string; metricOccupancy: string;
  metricJoined: string; metricExited: string; metricTotalRefunds: string;
  unitCount: string; unitPercent: string;
}

export const DEFAULT_REPORTS_CSV_LABELS: AdminReportsCsvLabels = {
  colSection: 'Section', colBranch: 'Branch', colMetric: 'Metric', colValue: 'Value', colUnit: 'Unit',
  sectionKpi: 'KPI Snapshot', sectionShift: 'Shift Occupancy', sectionMonthly: 'Income vs Expenses',
  sectionRevenueTrend: 'Revenue Trend', sectionStudentGrowth: 'Student Growth',
  sectionBranch: 'Branch Snapshot', sectionRefunds: 'Refunds Summary',
  metricRevenue: 'Revenue', metricExpenses: 'Expenses', metricNetProfit: 'Net Profit', metricRefunds: 'Refunds',
  metricIncome: 'Income', metricStudents: 'Students', metricOccupancy: 'Occupancy',
  metricJoined: 'Students Joined', metricExited: 'Students Exited',
  metricTotalRefunds: 'Processed Non-Deposit Refunds', unitCount: 'count', unitPercent: 'percent',
};

function escapeCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safeText = !isFiniteNumber && /^(?:[\t\r]|[\s\u0000-\u001F]*[=+\-@|])/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

function resolveIntlLocale(locale?: string): string {
  return locale === 'hi' ? 'hi-IN' : locale === 'en' ? 'en-IN' : locale?.trim() || 'en-IN';
}

export function buildAdminReportsRangeCsvFilename(
  range: AdminDashboardReportsAnalyticsRange,
  branch?: string,
  now: Date = new Date(),
): string {
  const safeBranch = branch && branch !== 'All Branches'
    ? `-${branch.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}` : '';
  return buildAdminDashboardReportsCsvFilename(`admin-reports-${range}${safeBranch}`, now);
}

/** Exports KPIs, shifts, monthly series, trends, student growth, branches, and refunds to CSV. */
export function buildAdminDashboardReportsFullCsv(
  dataset: AdminDashboardReportsAnalyticsDataset,
  branches: readonly AdminDashboardReportsAnalyticsBranchSummary[],
  range: AdminDashboardReportsAnalyticsRange,
  locale = 'en-IN',
  labelOverrides?: Partial<AdminReportsCsvLabels>,
): string {
  const L: AdminReportsCsvLabels = { ...DEFAULT_REPORTS_CSV_LABELS, ...labelOverrides };
  const currency = dataset.currencyCode.trim().toUpperCase();
  const intlLocale = resolveIntlLocale(locale);
  const toMajor = (minor: number) => adminDashboardReportsAnalyticsMinorToMajor(minor, currency, intlLocale);
  const hasCurrencyRows = branches.length > 0
    || dataset.kpis.some((k) => k.valueKind === 'currency' && k.amountMinor !== null)
    || (dataset.incomeVsExpense[range]?.length ?? 0) > 0
    || (dataset.revenueTrend[range]?.length ?? 0) > 0
    || typeof dataset.totalRefundMinor === 'number';
  if (hasCurrencyRows && !/^[A-Z]{3}$/.test(currency)) {
    throw new RangeError('A valid ISO-4217 currency code is required for report CSV export.');
  }

  const rows: unknown[][] = [[L.colSection, L.colBranch, L.colMetric, L.colValue, L.colUnit]];
  for (const kpi of dataset.kpis) {
    const val = kpi.valueKind === 'currency' ? (kpi.amountMinor === null ? '' : toMajor(kpi.amountMinor)) : (kpi.count ?? '');
    rows.push([L.sectionKpi, '', kpi.label, val, kpi.valueKind === 'currency' ? currency : L.unitCount]);
  }
  for (const shift of dataset.shiftOccupancy) rows.push([L.sectionShift, '', shift.name, shift.value, L.unitPercent]);
  for (const p of dataset.incomeVsExpense[range] ?? []) {
    rows.push([L.sectionMonthly, '', `${p.month} - ${L.metricIncome}`, toMajor(p.incomeMinor), currency]);
    rows.push([L.sectionMonthly, '', `${p.month} - ${L.metricExpenses}`, toMajor(p.expenseMinor), currency]);
    if (typeof p.refundMinor === 'number') rows.push([L.sectionMonthly, '', `${p.month} - ${L.metricRefunds}`, toMajor(p.refundMinor), currency]);
  }
  for (const p of dataset.revenueTrend[range] ?? []) rows.push([L.sectionRevenueTrend, '', p.month, toMajor(p.revenueMinor), currency]);
  for (const p of dataset.studentGrowth[range] ?? []) {
    rows.push([L.sectionStudentGrowth, '', `${p.month} - ${L.metricJoined}`, p.joined, L.unitCount]);
    rows.push([L.sectionStudentGrowth, '', `${p.month} - ${L.metricExited}`, p.exited, L.unitCount]);
  }
  for (const b of branches) {
    const refundMinor = typeof b.refundMinor === 'number' ? b.refundMinor : 0;
    rows.push([L.sectionBranch, b.branch, L.metricRevenue, toMajor(b.revenueMinor), currency]);
    rows.push([L.sectionBranch, b.branch, L.metricExpenses, toMajor(b.expenseMinor), currency]);
    if (typeof b.refundMinor === 'number') rows.push([L.sectionBranch, b.branch, L.metricRefunds, toMajor(refundMinor), currency]);
    rows.push([L.sectionBranch, b.branch, L.metricNetProfit, toMajor(b.revenueMinor - b.expenseMinor - refundMinor), currency]);
    rows.push([L.sectionBranch, b.branch, L.metricStudents, b.students, L.unitCount]);
    rows.push([L.sectionBranch, b.branch, L.metricOccupancy, b.occupancy, L.unitPercent]);
  }
  if (typeof dataset.totalRefundMinor === 'number') rows.push([L.sectionRefunds, '', L.metricTotalRefunds, toMajor(dataset.totalRefundMinor), currency]);
  return `\uFEFF${rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')}`;
}
