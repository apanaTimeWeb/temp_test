import { Module } from '@nestjs/common';
import { DashboardOverviewModule } from './dashboard-overview/dashboard-overview.module.ts';
import { DashboardReportsModule } from './dashboard-reports/dashboard-reports.module.ts';

@Module({
  imports: [DashboardOverviewModule, DashboardReportsModule],
  exports: [DashboardOverviewModule, DashboardReportsModule],
})
export class AdminDashboardDomainModule {}
