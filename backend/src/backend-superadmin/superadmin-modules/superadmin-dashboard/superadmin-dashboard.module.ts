// RESPONSIBILITY: NestJS module wiring for superadmin-dashboard.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminDashboardModule -> controllers/providers

import { Module } from '@nestjs/common';

import { DashboardOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/dashboard-overview.module.js';

@Module({
  imports: [DashboardOverviewModule],
  exports: [DashboardOverviewModule],
})
export class SuperadminDashboardModule {}
