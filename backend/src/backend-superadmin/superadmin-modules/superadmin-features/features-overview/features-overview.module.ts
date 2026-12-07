import { Module } from '@nestjs/common';
import { SuperadminFeaturesOverviewCommandController } from './overview-controllers/superadmin-features-overview-command.controller.ts';
import { SuperadminFeaturesOverviewQueryController } from './overview-controllers/superadmin-features-overview-query.controller.ts';
import { SuperadminFeaturesOverviewRagMapper } from './overview-mappers/superadmin-features-overview-rag.mapper.ts';
import { SuperadminFeaturesOverviewResponseMapper } from './overview-mappers/superadmin-features-overview-response.mapper.ts';
import { SuperadminFeaturesOverviewSearchRepository } from './overview-repositories/superadmin-features-overview-search.repository.ts';
import { SuperadminFeaturesOverviewApiGuardSimulationService } from './overview-services/superadmin-features-overview-api-guard-simulation.service.ts';
import { SuperadminFeaturesOverviewAuthorizationService } from './overview-services/superadmin-features-overview-authorization.service.ts';
import { SuperadminFeaturesOverviewPlanEntitlementUpdateService } from './overview-services/superadmin-features-overview-plan-entitlement-update.service.ts';
import { SuperadminFeaturesOverviewPlatformModuleStateQueryService } from './overview-services/superadmin-features-overview-platform-module-state-query.service.ts';
import { SuperadminFeaturesOverviewPlatformToggleService } from './overview-services/superadmin-features-overview-platform-toggle.service.ts';

@Module({
  controllers: [
    SuperadminFeaturesOverviewQueryController,
    SuperadminFeaturesOverviewCommandController,
  ],
  providers: [
    SuperadminFeaturesOverviewSearchRepository,
    SuperadminFeaturesOverviewResponseMapper,
    SuperadminFeaturesOverviewRagMapper,
    SuperadminFeaturesOverviewAuthorizationService,
    SuperadminFeaturesOverviewPlatformModuleStateQueryService,
    SuperadminFeaturesOverviewPlatformToggleService,
    SuperadminFeaturesOverviewPlanEntitlementUpdateService,
    SuperadminFeaturesOverviewApiGuardSimulationService,
  ],
  exports: [
    SuperadminFeaturesOverviewPlatformModuleStateQueryService,
    SuperadminFeaturesOverviewSearchRepository,
  ],
})
export class FeaturesOverviewModule {}
