// RESPONSIBILITY: NestJS module wiring for dashboard-overview: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> DashboardOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminDashboardOverviewController } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-controllers/superadmin-dashboard-overview.controller.js';
import { SuperadminDashboardOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview.service.js';
import { SuperadminDashboardOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-read.repository.js';

@Module({
  controllers: [SuperadminDashboardOverviewController],
  providers: [SuperadminDashboardOverviewService, SuperadminDashboardOverviewReadRepository],
  exports: [SuperadminDashboardOverviewService],
})
export class DashboardOverviewModule {}
