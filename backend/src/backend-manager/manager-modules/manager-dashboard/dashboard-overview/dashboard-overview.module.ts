// RESPONSIBILITY: Autonomous sub-module NestJS registration for dashboard-overview (Rule 0A.2).
// FLOW: DashboardOverviewModule -> ManagerDashboardModule
import { Module } from '@nestjs/common';
import { ManagerDashboardOverviewQueryController } from './overview-controllers/manager-dashboard-overview.controller.ts';
import { ManagerDashboardOverviewRepository } from './overview-repositories/manager-dashboard-overview.repository.ts';
import { ManagerDashboardOverviewService } from './overview-services/manager-dashboard-overview.service.ts';

@Module({
  controllers: [ManagerDashboardOverviewQueryController],
  providers: [ManagerDashboardOverviewRepository, ManagerDashboardOverviewService],
  exports: [ManagerDashboardOverviewService],
})
export class DashboardOverviewModule {}
