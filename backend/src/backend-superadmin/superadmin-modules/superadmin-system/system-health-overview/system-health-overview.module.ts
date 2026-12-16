// RESPONSIBILITY: NestJS module wiring for system-health-overview with SuperadminCoreModule and explicit factory DI.
// FLOW: superadmin domain aggregator module -> SystemHealthOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSystemHealthOverviewController } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-controllers/superadmin-system-health-overview.controller.js';
import { SuperadminSystemHealthOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.repository.js';
import { SuperadminSystemHealthOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-services/superadmin-system-health-overview.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminSystemHealthOverviewController],
  providers: [
    SuperadminSystemHealthOverviewReadRepository,
    {
      provide: SuperadminSystemHealthOverviewService,
      useFactory: (
        repo: SuperadminSystemHealthOverviewReadRepository,
        configService?: ConfigService,
      ) => new SuperadminSystemHealthOverviewService(repo, configService),
      inject: [SuperadminSystemHealthOverviewReadRepository, { token: ConfigService, optional: true }],
    },
  ],
  exports: [SuperadminSystemHealthOverviewService],
})
export class SystemHealthOverviewModule {}
