'use client';
// RESPONSIBILITY: Render the chart visualization grid for manager reports using supplied feature data.

import { ManagerDashboardReportsAbsenteesChart } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_charts/ManagerDashboardReportsAbsenteesChart';
import { ManagerDashboardReportsAttendanceChart } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_charts/ManagerDashboardReportsAttendanceChart';
import { ManagerDashboardReportsComplaintsChart } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_charts/ManagerDashboardReportsComplaintsChart';
import { ManagerDashboardReportsGrowthChart } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_charts/ManagerDashboardReportsGrowthChart';
import { ManagerDashboardReportsShiftOccupancyChart } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_charts/ManagerDashboardReportsShiftOccupancyChart';
import type { ManagerDashboardReportsData } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { useTranslations } from 'next-intl';

export function ManagerDashboardReportsChartsGrid({
  data,
  dateRange = 'This Month',
}: {
  data: ManagerDashboardReportsData;
  dateRange?: string;
}) {
  const tManagerUi = useTranslations('manager.manager_reports.ui');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-caption font-bold uppercase tracking-wider text-text-secondary">
          {tManagerUi('analytics_trajectories_title')}
        </h2>
        <span className="text-badge font-semibold px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary-text border border-border">
          {tManagerUi('active_scope', { scope: dateRange })}
        </span>
      </div>
      <div className="mgr-chart-grid mgr-section-gap">
        <ManagerDashboardReportsShiftOccupancyChart data={data.occupancyData} />
        <ManagerDashboardReportsGrowthChart data={data.growthData} />
        <ManagerDashboardReportsAttendanceChart data={data.attendanceData} dateRange={dateRange} />
        <ManagerDashboardReportsAbsenteesChart data={data.absenteesChartData} />
        <ManagerDashboardReportsComplaintsChart data={data.complaintsData} />
      </div>
    </div>
  );
}
