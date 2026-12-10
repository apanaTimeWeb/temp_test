// RESPONSIBILITY: Superadmin module artifact for superadmin-dashboard.module.ts.
import { Module } from '@nestjs/common';
import { DashboardOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/dashboard-overview.module.js';

@Module({
  imports: [DashboardOverviewModule],
  exports: [DashboardOverviewModule],
})
export class SuperadminDashboardModule {}
