// RESPONSIBILITY: Autonomous sub-module NestJS registration for dashboard-overview (Rule 0A.2).
// FLOW: manager domain aggregator module -> DashboardOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerDashboardOverviewQueryController } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-controllers/manager-dashboard-overview.controller.js';
import { ManagerDashboardOverviewCountsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-counts.repository.js';
import { ManagerDashboardOverviewRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview.repository.js';
import { ManagerDashboardOverviewService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-services/manager-dashboard-overview.service.js';

@Module({
  controllers: [ManagerDashboardOverviewQueryController],
  providers: [
    ManagerDashboardOverviewCountsRepository,
    ManagerDashboardOverviewRepository,
    ManagerDashboardOverviewService,
  ],
  exports: [ManagerDashboardOverviewService],
})
export class DashboardOverviewModule {}
