// RESPONSIBILITY: Autonomous sub-module NestJS registration for dashboard-overview (Rule 0A.2).
// FLOW: DashboardOverviewModule -> ManagerDashboardModule
import { Module } from '@nestjs/common';
import { ManagerDashboardOverviewQueryController } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-controllers/manager-dashboard-overview.controller.js';
import { ManagerDashboardOverviewRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview.repository.js';
import { ManagerDashboardOverviewService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-services/manager-dashboard-overview.service.js';

@Module({
  controllers: [ManagerDashboardOverviewQueryController],
  providers: [ManagerDashboardOverviewRepository, ManagerDashboardOverviewService],
  exports: [ManagerDashboardOverviewService],
})
export class DashboardOverviewModule {}
