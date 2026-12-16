// RESPONSIBILITY: NestJS module wiring for subscriptions-overview with SuperadminCoreModule and factory DI.
// FLOW: superadmin domain aggregator module -> SubscriptionsOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSubscriptionsOverviewCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-controllers/superadmin-subscriptions-overview-command.controller.js';
import { SuperadminSubscriptionsOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-controllers/superadmin-subscriptions-overview-query.controller.js';
import { SuperadminSubscriptionsOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-rag.mapper.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import { SuperadminSubscriptionsOverviewSubscriptionMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-subscription.mapper.js';
import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';
import { SuperadminSubscriptionsOverviewOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-orchestrator.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionActionService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-action.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-create.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-history.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-list-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-update.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminSubscriptionsOverviewQueryController,
    SuperadminSubscriptionsOverviewCommandController,
  ],
  providers: [
    SuperadminSubscriptionsOverviewSearchRepository,
    SuperadminSubscriptionsOverviewSubscriptionMapper,
    SuperadminSubscriptionsOverviewResponseMapper,
    SuperadminSubscriptionsOverviewRagMapper,
    SuperadminSubscriptionsOverviewAuthorizationService,
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionListQueryService,
      useFactory: (
        auth: SuperadminSubscriptionsOverviewAuthorizationService,
        repo: SuperadminSubscriptionsOverviewSearchRepository,
        responseMapper: SuperadminSubscriptionsOverviewResponseMapper,
        ragMapper: SuperadminSubscriptionsOverviewRagMapper,
      ) =>
        new SuperadminSubscriptionsOverviewSubscriptionListQueryService(
          auth,
          repo,
          responseMapper,
          ragMapper,
        ),
      inject: [
        SuperadminSubscriptionsOverviewAuthorizationService,
        SuperadminSubscriptionsOverviewSearchRepository,
        SuperadminSubscriptionsOverviewResponseMapper,
        SuperadminSubscriptionsOverviewRagMapper,
      ],
    },
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService,
      useFactory: (
        auth: SuperadminSubscriptionsOverviewAuthorizationService,
        repo: SuperadminSubscriptionsOverviewSearchRepository,
        responseMapper: SuperadminSubscriptionsOverviewResponseMapper,
      ) =>
        new SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService(
          auth,
          repo,
          responseMapper,
        ),
      inject: [
        SuperadminSubscriptionsOverviewAuthorizationService,
        SuperadminSubscriptionsOverviewSearchRepository,
        SuperadminSubscriptionsOverviewResponseMapper,
      ],
    },
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionHistoryService,
      useFactory: (
        auth: SuperadminSubscriptionsOverviewAuthorizationService,
        repo: SuperadminSubscriptionsOverviewSearchRepository,
      ) => new SuperadminSubscriptionsOverviewSubscriptionHistoryService(auth, repo),
      inject: [
        SuperadminSubscriptionsOverviewAuthorizationService,
        SuperadminSubscriptionsOverviewSearchRepository,
      ],
    },
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionCreateService,
      useFactory: (
        auth: SuperadminSubscriptionsOverviewAuthorizationService,
        repo: SuperadminSubscriptionsOverviewSearchRepository,
        responseMapper: SuperadminSubscriptionsOverviewResponseMapper,
      ) =>
        new SuperadminSubscriptionsOverviewSubscriptionCreateService(
          auth,
          repo,
          responseMapper,
        ),
      inject: [
        SuperadminSubscriptionsOverviewAuthorizationService,
        SuperadminSubscriptionsOverviewSearchRepository,
        SuperadminSubscriptionsOverviewResponseMapper,
      ],
    },
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionUpdateService,
      useFactory: (
        auth: SuperadminSubscriptionsOverviewAuthorizationService,
        repo: SuperadminSubscriptionsOverviewSearchRepository,
        responseMapper: SuperadminSubscriptionsOverviewResponseMapper,
      ) =>
        new SuperadminSubscriptionsOverviewSubscriptionUpdateService(
          auth,
          repo,
          responseMapper,
        ),
      inject: [
        SuperadminSubscriptionsOverviewAuthorizationService,
        SuperadminSubscriptionsOverviewSearchRepository,
        SuperadminSubscriptionsOverviewResponseMapper,
      ],
    },
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionActionService,
      useFactory: (
        auth: SuperadminSubscriptionsOverviewAuthorizationService,
        repo: SuperadminSubscriptionsOverviewSearchRepository,
        responseMapper: SuperadminSubscriptionsOverviewResponseMapper,
      ) =>
        new SuperadminSubscriptionsOverviewSubscriptionActionService(
          auth,
          repo,
          responseMapper,
        ),
      inject: [
        SuperadminSubscriptionsOverviewAuthorizationService,
        SuperadminSubscriptionsOverviewSearchRepository,
        SuperadminSubscriptionsOverviewResponseMapper,
      ],
    },
    SuperadminSubscriptionsOverviewOrchestratorService,
  ],
  exports: [
    SuperadminSubscriptionsOverviewOrchestratorService,
    SuperadminSubscriptionsOverviewSearchRepository,
  ],
})
export class SubscriptionsOverviewModule {}
