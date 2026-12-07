import { Module } from '@nestjs/common';
import { SuperadminDashboardOverviewController } from './overview-controllers/superadmin-dashboard-overview.controller.ts';
import { SuperadminDashboardOverviewService } from './overview-services/superadmin-dashboard-overview.service.ts';

@Module({
  controllers: [SuperadminDashboardOverviewController],
  providers: [SuperadminDashboardOverviewService],
  exports: [SuperadminDashboardOverviewService],
})
export class DashboardOverviewModule {}
