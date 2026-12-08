// RESPONSIBILITY: Pure aggregator NestJS module for manager-dashboard (Rule 0A.2 Domain Quarantine).
// FLOW: ManagerDashboardModule -> BackendManagerModule
import { Module } from '@nestjs/common';
import { DashboardOverviewModule } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/dashboard-overview.module.js';
import { DashboardReportsModule } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/dashboard-reports.module.js';

@Module({
  imports: [DashboardOverviewModule, DashboardReportsModule],
  exports: [DashboardOverviewModule, DashboardReportsModule],
})
export class ManagerDashboardModule {}
