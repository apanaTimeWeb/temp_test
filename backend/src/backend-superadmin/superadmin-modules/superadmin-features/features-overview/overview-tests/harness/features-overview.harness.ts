// RESPONSIBILITY: Standalone harness for features-overview (offline test execution).
// FLOW: unit tests -> features-overview.harness.ts -> seeded in-memory state

import { createFeaturesOverviewCoreStubs } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/contracts/core-contracts.stub.js';
import { SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-rag.mapper.js';
import { SuperadminFeaturesOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-response.mapper.js';
import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';
import { SuperadminFeaturesOverviewApiGuardSimulationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-api-guard-simulation.service.js';
import { SuperadminFeaturesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-authorization.service.js';
import { SuperadminFeaturesOverviewPlanEntitlementUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-plan-entitlement-update.service.js';
import { SuperadminFeaturesOverviewPlatformModuleStateQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-module-state-query.service.js';
import { SuperadminFeaturesOverviewPlatformToggleService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-toggle.service.js';
import { seedFeaturesOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-tests/harness/features-overview.seed.js';

import type { FeaturesOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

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
