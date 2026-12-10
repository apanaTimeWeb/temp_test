// RESPONSIBILITY: Standalone harness for subscriptions-active-subscribers (offline test execution).
// FLOW: unit tests -> subscriptions-active-subscribers.harness.ts -> seeded in-memory state

import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import { SuperadminSubscriptionsActiveSubscribersRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-mappers/superadmin-subscriptions-active-subscribers-rag.mapper.js';
import { SuperadminSubscriptionsActiveSubscribersResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-mappers/superadmin-subscriptions-active-subscribers-response.mapper.js';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';
import { SuperadminSubscriptionsActiveSubscribersSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-search.repository.js';
import { SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.js';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.js';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.js';
import { createActiveSubscribersCoreStubs } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/contracts/core-contracts.stub.js';
import { seedActiveSubscribersRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-tests/harness/subscriptions-active-subscribers.seed.js';

import type { SuperadminActiveSubscribersActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

export function createActiveSubscribersHarness() {
  const readRepository = new SuperadminSubscriptionsActiveSubscribersReadRepository();
  seedActiveSubscribersRepository(readRepository);
  const searchRepository = new SuperadminSubscriptionsActiveSubscribersSearchRepository(
    readRepository,
  );

  const stubs = createActiveSubscribersCoreStubs();
  const auth = new SuperadminSubscriptionsActiveSubscribersAuthorizationService();
  const responseMapper = new SuperadminSubscriptionsActiveSubscribersResponseMapper();
  const ragMapper = new SuperadminSubscriptionsActiveSubscribersRagMapper();

  const queryService = new SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService(
    auth,
    readRepository,
    responseMapper,
    ragMapper,
  );
  const bulkWhatsappService =
    new SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService(
      auth,
      readRepository,
      stubs.whatsapp,
    );

  const superadminActor: SuperadminActiveSubscribersActorContext = {
    actorId: '00000000-0000-4000-8000-000000000011',
    sessionId: '00000000-0000-4000-8000-000000000012',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS),
    requestId: '00000000-0000-4000-8000-000000000013',
  };

  return {
    queryService,
    bulkWhatsappService,
    readRepository,
    searchRepository,
    stubs,
    superadminActor,
  };
}
