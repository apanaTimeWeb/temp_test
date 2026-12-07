import { createInMemoryCoreStubs } from '../../contracts/core-contracts.stub.ts';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '../../overview-constants/superadmin-subscriptions-overview-constants.ts';
import { SuperadminSubscriptionsOverviewRagMapper } from '../../overview-mappers/superadmin-subscriptions-overview-rag.mapper.ts';
import { SuperadminSubscriptionsOverviewResponseMapper } from '../../overview-mappers/superadmin-subscriptions-overview-response.mapper.ts';
import { SuperadminSubscriptionsOverviewSearchRepository } from '../../overview-repositories/superadmin-subscriptions-overview-search.repository.ts';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '../../overview-services/superadmin-subscriptions-overview-authorization.service.ts';
import { SuperadminSubscriptionsOverviewOrchestratorService } from '../../overview-services/superadmin-subscriptions-overview-orchestrator.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionActionService } from '../../overview-services/superadmin-subscriptions-overview-subscription-action.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from '../../overview-services/superadmin-subscriptions-overview-subscription-create.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '../../overview-services/superadmin-subscriptions-overview-subscription-history.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '../../overview-services/superadmin-subscriptions-overview-subscription-list-query.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '../../overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from '../../overview-services/superadmin-subscriptions-overview-subscription-update.service.ts';
import type { SuperadminActorContext } from '../../overview-types/superadmin-subscriptions-overview-types.ts';
import { seedSubscriptionsOverviewRepository } from './subscriptions-overview.seed.ts';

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
