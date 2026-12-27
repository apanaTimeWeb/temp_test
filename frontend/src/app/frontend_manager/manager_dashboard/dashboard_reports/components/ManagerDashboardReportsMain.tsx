'use client';
// RESPONSIBILITY: Provide the page/orchestration entry component for dashboard reports wrapped in a module ErrorBoundary.

import { ManagerDashboardReportsErrorBoundary } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_states/ManagerDashboardReportsErrorBoundary';
import ManagerDashboardReportsPage from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_views/ManagerDashboardReportsPage';

export function ManagerDashboardReportsMain() {
  return (
    <ManagerDashboardReportsErrorBoundary>
      <ManagerDashboardReportsPage />
    </ManagerDashboardReportsErrorBoundary>
  );
}
