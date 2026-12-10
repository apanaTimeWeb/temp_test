// RESPONSIBILITY: NestJS module wiring for dashboard-overview: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> DashboardOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminDashboardOverviewQueryController } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-controllers/admin-dashboard-overview.controller.js';
import { AdminDashboardOverviewRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview.repository.js';
import { AdminDashboardOverviewService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-services/admin-dashboard-overview.service.js';

@Module({
  controllers: [AdminDashboardOverviewQueryController],
  providers: [AdminDashboardOverviewRepository, AdminDashboardOverviewService],
  exports: [AdminDashboardOverviewService],
})
export class DashboardOverviewModule {}
