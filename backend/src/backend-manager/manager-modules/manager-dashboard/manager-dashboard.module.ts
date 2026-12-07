// RESPONSIBILITY: Pure aggregator NestJS module for manager-dashboard (Rule 0A.2 Domain Quarantine).
// FLOW: ManagerDashboardModule -> BackendManagerModule
import { Module } from '@nestjs/common';
import { DashboardOverviewModule } from './dashboard-overview/dashboard-overview.module.ts';
import { DashboardReportsModule } from './dashboard-reports/dashboard-reports.module.ts';

@Module({
  imports: [DashboardOverviewModule, DashboardReportsModule],
  exports: [DashboardOverviewModule, DashboardReportsModule],
})
export class ManagerDashboardModule {}
