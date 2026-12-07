import { Module } from '@nestjs/common';
import { AdminDashboardOverviewQueryController } from './overview-controllers/admin-dashboard-overview.controller.ts';
import { AdminDashboardOverviewRepository } from './overview-repositories/admin-dashboard-overview.repository.ts';
import { AdminDashboardOverviewService } from './overview-services/admin-dashboard-overview.service.ts';

@Module({
  controllers: [AdminDashboardOverviewQueryController],
  providers: [AdminDashboardOverviewRepository, AdminDashboardOverviewService],
  exports: [AdminDashboardOverviewService],
})
export class DashboardOverviewModule {}
