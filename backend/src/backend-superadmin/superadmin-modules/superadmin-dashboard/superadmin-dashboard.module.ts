import { Module } from '@nestjs/common';
import { DashboardOverviewModule } from './dashboard-overview/dashboard-overview.module.ts';

@Module({
  imports: [DashboardOverviewModule],
  exports: [DashboardOverviewModule],
})
export class SuperadminDashboardModule {}
