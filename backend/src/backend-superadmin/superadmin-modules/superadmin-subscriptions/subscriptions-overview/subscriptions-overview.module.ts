import { Module } from '@nestjs/common';
import { SuperadminSubscriptionsOverviewCommandController } from './overview-controllers/superadmin-subscriptions-overview-command.controller.ts';
import { SuperadminSubscriptionsOverviewQueryController } from './overview-controllers/superadmin-subscriptions-overview-query.controller.ts';
import { SuperadminSubscriptionsOverviewRagMapper } from './overview-mappers/superadmin-subscriptions-overview-rag.mapper.ts';
import { SuperadminSubscriptionsOverviewResponseMapper } from './overview-mappers/superadmin-subscriptions-overview-response.mapper.ts';
import { SuperadminSubscriptionsOverviewSubscriptionMapper } from './overview-mappers/superadmin-subscriptions-overview-subscription.mapper.ts';
import { SuperadminSubscriptionsOverviewSearchRepository } from './overview-repositories/superadmin-subscriptions-overview-search.repository.ts';
import { SuperadminSubscriptionsOverviewAuthorizationService } from './overview-services/superadmin-subscriptions-overview-authorization.service.ts';
import { SuperadminSubscriptionsOverviewOrchestratorService } from './overview-services/superadmin-subscriptions-overview-orchestrator.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionActionService } from './overview-services/superadmin-subscriptions-overview-subscription-action.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from './overview-services/superadmin-subscriptions-overview-subscription-create.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from './overview-services/superadmin-subscriptions-overview-subscription-history.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from './overview-services/superadmin-subscriptions-overview-subscription-list-query.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from './overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from './overview-services/superadmin-subscriptions-overview-subscription-update.service.ts';

@Module({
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
    SuperadminSubscriptionsOverviewSubscriptionListQueryService,
    SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService,
    SuperadminSubscriptionsOverviewSubscriptionCreateService,
    SuperadminSubscriptionsOverviewSubscriptionUpdateService,
    SuperadminSubscriptionsOverviewSubscriptionActionService,
    SuperadminSubscriptionsOverviewSubscriptionHistoryService,
    SuperadminSubscriptionsOverviewOrchestratorService,
  ],
  exports: [
    SuperadminSubscriptionsOverviewOrchestratorService,
    SuperadminSubscriptionsOverviewSearchRepository,
  ],
})
export class SubscriptionsOverviewModule {}
