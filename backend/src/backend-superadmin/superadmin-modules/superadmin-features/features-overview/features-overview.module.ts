// RESPONSIBILITY: NestJS module wiring for features-overview: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> FeaturesOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminFeaturesOverviewCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-controllers/superadmin-features-overview-command.controller.js';
import { SuperadminFeaturesOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-controllers/superadmin-features-overview-query.controller.js';
import { SuperadminFeaturesOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-rag.mapper.js';
import { SuperadminFeaturesOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-response.mapper.js';
import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';
import { SuperadminFeaturesOverviewTenantsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-tenants-read.repository.js';
import { SuperadminFeaturesOverviewApiGuardSimulationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-api-guard-simulation.service.js';
import { SuperadminFeaturesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-authorization.service.js';
import { SuperadminFeaturesOverviewPlanEntitlementUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-plan-entitlement-update.service.js';
import { SuperadminFeaturesOverviewPlatformModuleStateQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-module-state-query.service.js';
import { SuperadminFeaturesOverviewPlatformToggleService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-toggle.service.js';

@Module({
  controllers: [SuperadminFeaturesOverviewQueryController, SuperadminFeaturesOverviewCommandController],
  providers: [
    SuperadminFeaturesOverviewTenantsReadRepository,
    SuperadminFeaturesOverviewSearchRepository,
    SuperadminFeaturesOverviewResponseMapper,
    SuperadminFeaturesOverviewRagMapper,
    SuperadminFeaturesOverviewAuthorizationService,
    SuperadminFeaturesOverviewPlatformModuleStateQueryService,
    SuperadminFeaturesOverviewPlatformToggleService,
    SuperadminFeaturesOverviewPlanEntitlementUpdateService,
    SuperadminFeaturesOverviewApiGuardSimulationService,
  ],
  exports: [SuperadminFeaturesOverviewPlatformModuleStateQueryService, SuperadminFeaturesOverviewSearchRepository],
})
export class FeaturesOverviewModule {}
