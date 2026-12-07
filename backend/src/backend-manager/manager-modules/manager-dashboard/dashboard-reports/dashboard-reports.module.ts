// RESPONSIBILITY: Autonomous sub-module NestJS registration for dashboard-reports (Rule 0A.2).
// FLOW: DashboardReportsModule -> ManagerDashboardModule
import { Module } from '@nestjs/common';
import { ManagerDashboardReportsQueryController } from './reports-controllers/manager-dashboard-reports.controller.ts';
import { ManagerDashboardReportsRepository } from './reports-repositories/manager-dashboard-reports.repository.ts';
import { ManagerDashboardReportsService } from './reports-services/manager-dashboard-reports.service.ts';

@Module({
  controllers: [ManagerDashboardReportsQueryController],
  providers: [ManagerDashboardReportsRepository, ManagerDashboardReportsService],
  exports: [ManagerDashboardReportsService],
})
export class DashboardReportsModule {}
