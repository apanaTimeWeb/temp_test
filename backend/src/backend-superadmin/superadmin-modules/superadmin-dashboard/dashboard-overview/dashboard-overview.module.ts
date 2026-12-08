import { Module } from '@nestjs/common';
import { SuperadminDashboardOverviewController } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-controllers/superadmin-dashboard-overview.controller.js';
import { SuperadminDashboardOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview.service.js';

@Module({
  controllers: [SuperadminDashboardOverviewController],
  providers: [SuperadminDashboardOverviewService],
  exports: [SuperadminDashboardOverviewService],
})
export class DashboardOverviewModule {}
