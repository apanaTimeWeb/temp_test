// RESPONSIBILITY: Admin module artifact for admin-dashboard.module.ts.
import { Module } from '@nestjs/common';
import { DashboardOverviewModule } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/dashboard-overview.module.js';
import { DashboardReportsModule } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/dashboard-reports.module.js';

@Module({
  imports: [DashboardOverviewModule, DashboardReportsModule],
  exports: [DashboardOverviewModule, DashboardReportsModule],
})
export class AdminDashboardDomainModule {}
