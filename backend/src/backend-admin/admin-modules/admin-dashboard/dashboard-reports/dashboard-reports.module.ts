// RESPONSIBILITY: Admin module artifact for dashboard-reports.module.ts.
import { Module } from '@nestjs/common';
import { AdminDashboardReportsQueryController } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-controllers/admin-dashboard-reports.controller.js';
import { AdminDashboardReportsRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-repositories/admin-dashboard-reports.repository.js';
import { AdminDashboardReportsService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-services/admin-dashboard-reports.service.js';

@Module({
  controllers: [AdminDashboardReportsQueryController],
  providers: [AdminDashboardReportsRepository, AdminDashboardReportsService],
  exports: [AdminDashboardReportsService],
})
export class DashboardReportsModule {}
