import { createFeaturesOverviewCoreStubs } from '../../contracts/core-contracts.stub.ts';
import { SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS } from '../../overview-constants/superadmin-features-overview-constants.ts';
import { SuperadminFeaturesOverviewRagMapper } from '../../overview-mappers/superadmin-features-overview-rag.mapper.ts';
import { SuperadminFeaturesOverviewResponseMapper } from '../../overview-mappers/superadmin-features-overview-response.mapper.ts';
import { SuperadminFeaturesOverviewSearchRepository } from '../../overview-repositories/superadmin-features-overview-search.repository.ts';
import { SuperadminFeaturesOverviewApiGuardSimulationService } from '../../overview-services/superadmin-features-overview-api-guard-simulation.service.ts';
import { SuperadminFeaturesOverviewAuthorizationService } from '../../overview-services/superadmin-features-overview-authorization.service.ts';
import { SuperadminFeaturesOverviewPlanEntitlementUpdateService } from '../../overview-services/superadmin-features-overview-plan-entitlement-update.service.ts';
import { SuperadminFeaturesOverviewPlatformModuleStateQueryService } from '../../overview-services/superadmin-features-overview-platform-module-state-query.service.ts';
import { SuperadminFeaturesOverviewPlatformToggleService } from '../../overview-services/superadmin-features-overview-platform-toggle.service.ts';
import type { FeaturesOverviewActorContext } from '../../overview-types/superadmin-features-overview-types.ts';
import { seedFeaturesOverviewRepository } from './features-overview.seed.ts';

export function createFeaturesOverviewHarness() {
  const repository = new SuperadminFeaturesOverviewSearchRepository();
  seedFeaturesOverviewRepository(repository);
  const stubs = createFeaturesOverviewCoreStubs();
  const auth = new SuperadminFeaturesOverviewAuthorizationService();
  const responseMapper = new SuperadminFeaturesOverviewResponseMapper();
  const ragMapper = new SuperadminFeaturesOverviewRagMapper();

  const listQuery = new SuperadminFeaturesOverviewPlatformModuleStateQueryService(
    auth,
    repository,
    responseMapper,
    ragMapper,
  );
  const toggleService = new SuperadminFeaturesOverviewPlatformToggleService(
    auth,
    repository,
    responseMapper,
    stubs.audit,
    stubs.outbox,
  );
  const entitlementService = new SuperadminFeaturesOverviewPlanEntitlementUpdateService(
    auth,
    repository,
    responseMapper,
    stubs.audit,
    stubs.outbox,
  );
  const simulationService = new SuperadminFeaturesOverviewApiGuardSimulationService(
    auth,
    repository,
  );

  const superadminActor: FeaturesOverviewActorContext = {
    actorId: '00000000-0000-4000-8000-000000000031',
    sessionId: '00000000-0000-4000-8000-000000000032',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS),
    requestId: '00000000-0000-4000-8000-000000000033',
  };

  return {
    listQuery,
    toggleService,
    entitlementService,
    simulationService,
    stubs,
    superadminActor,
  };
}
