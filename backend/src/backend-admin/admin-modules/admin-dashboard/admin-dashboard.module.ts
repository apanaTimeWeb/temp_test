// RESPONSIBILITY: NestJS module wiring for admin-dashboard.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> AdminDashboardDomainModule -> controllers/providers

import { Module } from '@nestjs/common';

import { DashboardOverviewModule } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/dashboard-overview.module.js';
import { DashboardReportsModule } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/dashboard-reports.module.js';

@Module({
  imports: [DashboardOverviewModule, DashboardReportsModule],
  exports: [DashboardOverviewModule, DashboardReportsModule],
})
export class AdminDashboardDomainModule {}
