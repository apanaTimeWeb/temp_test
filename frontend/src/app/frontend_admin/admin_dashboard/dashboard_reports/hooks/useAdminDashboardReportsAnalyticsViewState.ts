'use client';
// DATA FLOW: dashboard_reports route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.

import { fetchAdminDashboardReportsAnalytics } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/api/admin_dashboard_reports.api';
import { ADMIN_DASHBOARD_REPORTS_ANALYTICS_DEMO_DATA } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/config/admin_dashboard_reports.demo_data';
import { ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/config/admin_dashboard_reports.url_config';
import type {
  AdminDashboardReportsAnalyticsDataset,
  AdminDashboardReportsAnalyticsOccupancyItemToken,
  AdminDashboardReportsAnalyticsRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { useEffect, useMemo, useState } from 'react';

const OCCUPANCY_TOKENS: readonly AdminDashboardReportsAnalyticsOccupancyItemToken[] = [
  'chart-primary',
  'chart-success',
  'chart-warning',
  'chart-info',
  'chart-danger',
  'chart-secondary',
];

function mapReportRecordToDataset(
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
      branch: String(b.branchName ?? 'Branch'),
      revenueMinor: Number(b.revenueMinor ?? 0),
      expenseMinor: 0,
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
    exited: 0,
  }));

  return {
    currencyCode,
    kpis: [
      {
        label: 'Total Revenue This Month',
        amountMinor: Number.isFinite(totalRevenueMinor) ? totalRevenueMinor : 0,
        count: null,
        trend: { value: '', up: true },
        sub: 'Gross fees collected',
        valueKind: 'currency',
      },
      {
        label: 'Total Expenses',
        amountMinor: Number.isFinite(totalExpenseMinor) ? totalExpenseMinor : 0,
        count: null,
        trend: { value: '', up: false },
        sub: 'Rent + Utilities + Staff',
        valueKind: 'currency',
      },
      {
        label: 'Net Profit',
        amountMinor: Number.isFinite(netProfitMinor) ? netProfitMinor : 0,
        count: null,
        trend: { value: '', up: netProfitMinor >= 0 },
        sub: 'Revenue minus expenses',
        valueKind: 'currency',
      },
      {
        label: 'Active Students',
        amountMinor: null,
        count: totalActiveStudents,
        trend: { value: '', up: true },
        sub: 'Currently enrolled',
        valueKind: 'count',
      },
    ],
    incomeVsExpense: {
      thisMonth: range === 'thisMonth' ? incomeVsExpensePoints : [],
      last3Months: range === 'last3Months' ? incomeVsExpensePoints : [],
      thisYear: range === 'thisYear' ? incomeVsExpensePoints : [],
    },
    shiftOccupancy,
    revenueTrend: {
      thisMonth: range === 'thisMonth' ? revenueTrendPoints : [],
      last3Months: range === 'last3Months' ? revenueTrendPoints : [],
      thisYear: range === 'thisYear' ? revenueTrendPoints : [],
    },
    studentGrowth: {
      thisMonth: range === 'thisMonth' ? studentGrowthPoints : [],
      last3Months: range === 'last3Months' ? studentGrowthPoints : [],
      thisYear: range === 'thisYear' ? studentGrowthPoints : [],
    },
    branchSummary,
  };
}

export default function useAdminDashboardReportsAnalyticsViewState(isDemoMode: boolean) {
  const [range, setRange] = useState<AdminDashboardReportsAnalyticsRange>('last3Months');
  const [branch, setBranch] = useState('All Branches');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const [liveData, setLiveData] = useState<AdminDashboardReportsAnalyticsDataset>(ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminDashboardReportsAnalytics({
      range,
      branchId: selectedBranchId !== 'all' ? selectedBranchId : undefined,
    })
      .then((records) => {
        if (!active || !Array.isArray(records) || records.length === 0) return;
        const first = records[0];
        if (first && typeof first === 'object') {
          setLiveData(mapReportRecordToDataset(first as Record<string, unknown>, range));
        }
      })
      .catch(() => {
        if (active) setLiveData(ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA);
      });
    return () => {
      active = false;
    };
  }, [isDemoMode, range, selectedBranchId]);

  const data = useMemo(() => (isDemoMode ? ADMIN_DASHBOARD_REPORTS_ANALYTICS_DEMO_DATA : liveData), [isDemoMode, liveData]);
  const branchOptions = useMemo(() => data.branchSummary.map((row) => row.branch), [data.branchSummary]);

  useEffect(() => {
    if (isAllBranches || !selectedBranch) {
      setBranch('All Branches');
    } else {
      const matched = branchOptions.find(
        (b) => b.toLowerCase().includes(selectedBranch.name.toLowerCase()) || selectedBranch.name.toLowerCase().includes(b.toLowerCase())
      );
      setBranch(matched ?? 'All Branches');
    }
  }, [selectedBranch, isAllBranches, branchOptions]);

  const filteredBranches = useMemo(() => branch === 'All Branches' ? data.branchSummary : data.branchSummary.filter((row) => row.branch === branch), [branch, data.branchSummary]);
  return { range, setRange, branch, setBranch, data, branchOptions, filteredBranches } as const;
}
