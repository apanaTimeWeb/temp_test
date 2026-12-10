// RESPONSIBILITY: Standalone harness for subscriptions-overview (offline test execution).
// FLOW: unit tests -> subscriptions-overview.harness.ts -> seeded in-memory state

import { createInMemoryCoreStubs } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/contracts/core-contracts.stub.js';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-rag.mapper.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';
import { SuperadminSubscriptionsOverviewOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-orchestrator.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionActionService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-action.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-create.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-history.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-list-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-update.service.js';
import { seedSubscriptionsOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-tests/harness/subscriptions-overview.seed.js';

import type { SuperadminActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export function createSubscriptionsOverviewHarness() {
  const repository = new SuperadminSubscriptionsOverviewSearchRepository();
  seedSubscriptionsOverviewRepository(repository);

  const stubs = createInMemoryCoreStubs();
  const auth = new SuperadminSubscriptionsOverviewAuthorizationService();
  const responseMapper = new SuperadminSubscriptionsOverviewResponseMapper();
  const ragMapper = new SuperadminSubscriptionsOverviewRagMapper();

  const listQuery = new SuperadminSubscriptionsOverviewSubscriptionListQueryService(
    auth,
    repository,
    responseMapper,
    ragMapper,
  );
  const summaryQuery = new SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService(
    auth,
    repository,
    responseMapper,
  );
  const createService = new SuperadminSubscriptionsOverviewSubscriptionCreateService(
    auth,
    repository,
    responseMapper,
    stubs.idempotency,
    stubs.audit,
    stubs.outbox,
  );
  const updateService = new SuperadminSubscriptionsOverviewSubscriptionUpdateService(
    auth,
    repository,
    responseMapper,
    stubs.idempotency,
    stubs.audit,
    stubs.outbox,
  );
  const actionService = new SuperadminSubscriptionsOverviewSubscriptionActionService(
    auth,
    repository,
    responseMapper,
    stubs.idempotency,
    stubs.audit,
    stubs.outbox,
  );
  const historyService = new SuperadminSubscriptionsOverviewSubscriptionHistoryService(
    auth,
    repository,
  );

  const orchestrator = new SuperadminSubscriptionsOverviewOrchestratorService(
    listQuery,
    summaryQuery,
    createService,
    updateService,
    actionService,
    historyService,
  );

  const superadminActor: SuperadminActorContext = {
    actorId: '00000000-0000-4000-8000-000000000001',
    sessionId: '00000000-0000-4000-8000-000000000002',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS),
    requestId: '00000000-0000-4000-8000-000000000003',
    ipAddress: '127.0.0.1',
  };

  return {
    orchestrator,
    repository,
    stubs,
    superadminActor,
  };
}
