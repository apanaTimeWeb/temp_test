import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS } from '../../active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.ts';
import { SuperadminSubscriptionsActiveSubscribersRagMapper } from '../../active-subscribers-mappers/superadmin-subscriptions-active-subscribers-rag.mapper.ts';
import { SuperadminSubscriptionsActiveSubscribersResponseMapper } from '../../active-subscribers-mappers/superadmin-subscriptions-active-subscribers-response.mapper.ts';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '../../active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.ts';
import { SuperadminSubscriptionsActiveSubscribersSearchRepository } from '../../active-subscribers-repositories/superadmin-subscriptions-active-subscribers-search.repository.ts';
import { SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService } from '../../active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.ts';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from '../../active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.ts';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService } from '../../active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.ts';
import type { SuperadminActiveSubscribersActorContext } from '../../active-subscribers-types/superadmin-subscriptions-active-subscribers-types.ts';
import { createActiveSubscribersCoreStubs } from '../../contracts/core-contracts.stub.ts';
import { seedActiveSubscribersRepository } from './subscriptions-active-subscribers.seed.ts';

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
