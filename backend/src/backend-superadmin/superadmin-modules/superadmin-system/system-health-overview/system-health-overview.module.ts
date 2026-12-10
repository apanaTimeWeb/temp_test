// RESPONSIBILITY: NestJS module wiring for system-health-overview: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SystemHealthOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSystemHealthOverviewController } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-controllers/superadmin-system-health-overview.controller.js';
import { SuperadminSystemHealthOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-services/superadmin-system-health-overview.service.js';
import { SuperadminSystemHealthOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.repository.js';

@Module({
  controllers: [SuperadminSystemHealthOverviewController],
  providers: [SuperadminSystemHealthOverviewService, SuperadminSystemHealthOverviewReadRepository],
  exports: [SuperadminSystemHealthOverviewService],
})
export class SystemHealthOverviewModule {}
