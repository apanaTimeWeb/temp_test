// RESPONSIBILITY: Autonomous sub-module NestJS registration for dashboard-reports (Rule 0A.2).
// FLOW: manager domain aggregator module -> DashboardReportsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerDashboardReportsQueryController } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-controllers/manager-dashboard-reports.controller.js';
import { ManagerDashboardReportsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports.repository.js';
import { ManagerDashboardReportsService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-services/manager-dashboard-reports.service.js';

@Module({
  controllers: [ManagerDashboardReportsQueryController],
  providers: [ManagerDashboardReportsRepository, ManagerDashboardReportsService],
  exports: [ManagerDashboardReportsService],
})
export class DashboardReportsModule {}
