import { Module } from '@nestjs/common';
import { SuperadminSubscriptionsActiveSubscribersQueryController } from './active-subscribers-controllers/superadmin-subscriptions-active-subscribers-query.controller.ts';
import { SuperadminSubscriptionsActiveSubscribersRagMapper } from './active-subscribers-mappers/superadmin-subscriptions-active-subscribers-rag.mapper.ts';
import { SuperadminSubscriptionsActiveSubscribersResponseMapper } from './active-subscribers-mappers/superadmin-subscriptions-active-subscribers-response.mapper.ts';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from './active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.ts';
import { SuperadminSubscriptionsActiveSubscribersSearchRepository } from './active-subscribers-repositories/superadmin-subscriptions-active-subscribers-search.repository.ts';
import { SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService } from './active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.ts';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from './active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.ts';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService } from './active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.ts';

@Module({
  controllers: [SuperadminSubscriptionsActiveSubscribersQueryController],
  providers: [
    SuperadminSubscriptionsActiveSubscribersReadRepository,
    SuperadminSubscriptionsActiveSubscribersSearchRepository,
    SuperadminSubscriptionsActiveSubscribersResponseMapper,
    SuperadminSubscriptionsActiveSubscribersRagMapper,
    SuperadminSubscriptionsActiveSubscribersAuthorizationService,
    SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService,
    SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService,
  ],
  exports: [
    SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService,
    SuperadminSubscriptionsActiveSubscribersReadRepository,
  ],
})
export class SubscriptionsActiveSubscribersModule {}
