import { Module } from '@nestjs/common';
import { AdminDashboardReportsQueryController } from './reports-controllers/admin-dashboard-reports.controller.ts';
import { AdminDashboardReportsRepository } from './reports-repositories/admin-dashboard-reports.repository.ts';
import { AdminDashboardReportsService } from './reports-services/admin-dashboard-reports.service.ts';

@Module({
  controllers: [AdminDashboardReportsQueryController],
  providers: [AdminDashboardReportsRepository, AdminDashboardReportsService],
  exports: [AdminDashboardReportsService],
})
export class DashboardReportsModule {}
