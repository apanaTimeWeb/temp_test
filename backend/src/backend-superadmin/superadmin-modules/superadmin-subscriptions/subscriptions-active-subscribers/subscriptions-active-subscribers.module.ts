// RESPONSIBILITY: NestJS module wiring for subscriptions-active-subscribers: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SubscriptionsActiveSubscribersModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSubscriptionsActiveSubscribersQueryQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-controllers/superadmin-subscriptions-active-subscribers-query.controller.js';
import { SuperadminSubscriptionsActiveSubscribersQueryCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-controllers/superadmin-subscriptions-active-subscribers-command.controller.js';
import { SuperadminSubscriptionsActiveSubscribersRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-mappers/superadmin-subscriptions-active-subscribers-rag.mapper.js';
import { SuperadminSubscriptionsActiveSubscribersResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-mappers/superadmin-subscriptions-active-subscribers-response.mapper.js';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';
import { SuperadminSubscriptionsActiveSubscribersSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-search.repository.js';
import { SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.js';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.js';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.js';

@Module({
  controllers: [SuperadminSubscriptionsActiveSubscribersQueryQueryController, SuperadminSubscriptionsActiveSubscribersQueryCommandController],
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
