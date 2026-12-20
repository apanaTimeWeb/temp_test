// RESPONSIBILITY: NestJS module wiring for integrations-overview: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> IntegrationsOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminIntegrationsOverviewController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-controllers/superadmin-integrations-overview.controller.js';
import { SuperadminIntegrationsOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-mappers/superadmin-integrations-overview-rag.mapper.js';
import { SuperadminIntegrationsOverviewProbeRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-probe.repository.js';
import { SuperadminIntegrationsOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-read.repository.js';
import { SuperadminIntegrationsOverviewApiGuardProbeService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-services/superadmin-integrations-overview-api-guard-probe.service.js';
import { SuperadminIntegrationsOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-services/superadmin-integrations-overview.service.js';

@Module({
  controllers: [SuperadminIntegrationsOverviewController],
  providers: [
    SuperadminIntegrationsOverviewProbeRepository,
    SuperadminIntegrationsOverviewReadRepository,
    SuperadminIntegrationsOverviewRagMapper,
    SuperadminIntegrationsOverviewService,
    SuperadminIntegrationsOverviewApiGuardProbeService,
  ],
  exports: [SuperadminIntegrationsOverviewService],
})
export class IntegrationsOverviewModule {}
