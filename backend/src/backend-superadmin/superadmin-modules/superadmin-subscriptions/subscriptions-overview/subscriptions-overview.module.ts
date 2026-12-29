// RESPONSIBILITY: NestJS module wiring for subscriptions-overview with SuperadminCoreModule and factory DI.
// FLOW: superadmin domain aggregator module -> SubscriptionsOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSubscriptionsOverviewCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-controllers/superadmin-subscriptions-overview-command.controller.js';
import { SuperadminSubscriptionsOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-controllers/superadmin-subscriptions-overview-query.controller.js';
import { SuperadminSubscriptionsOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-rag.mapper.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import { SuperadminSubscriptionsOverviewSubscriptionMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-subscription.mapper.js';
import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import { SuperadminSubscriptionsOverviewWhatsappRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-whatsapp.repository.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';
import { SuperadminSubscriptionsOverviewBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-bulk-whatsapp-dispatch.service.js';
import { SuperadminSubscriptionsOverviewOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-orchestrator.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionActionService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-action.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-create.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-history.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-list-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-update.service.js';

const Auth = SuperadminSubscriptionsOverviewAuthorizationService;
const Repo = SuperadminSubscriptionsOverviewSearchRepository;
const WaRepo = SuperadminSubscriptionsOverviewWhatsappRepository;
const ResMap = SuperadminSubscriptionsOverviewResponseMapper;
const RagMap = SuperadminSubscriptionsOverviewRagMapper;

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminSubscriptionsOverviewQueryController, SuperadminSubscriptionsOverviewCommandController],
  providers: [
    Repo, WaRepo, SuperadminSubscriptionsOverviewSubscriptionMapper, ResMap, RagMap, Auth,
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionListQueryService,
      useFactory: (a: typeof Auth.prototype, r: typeof Repo.prototype, m: typeof ResMap.prototype, g: typeof RagMap.prototype) =>
        new SuperadminSubscriptionsOverviewSubscriptionListQueryService(a, r, m, g),
      inject: [Auth, Repo, ResMap, RagMap],
    },
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService,
      useFactory: (a: typeof Auth.prototype, r: typeof Repo.prototype, m: typeof ResMap.prototype) =>
        new SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService(a, r, m),
      inject: [Auth, Repo, ResMap],
    },
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionHistoryService,
      useFactory: (a: typeof Auth.prototype, r: typeof Repo.prototype) =>
        new SuperadminSubscriptionsOverviewSubscriptionHistoryService(a, r),
      inject: [Auth, Repo],
    },
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionCreateService,
      useFactory: (a: typeof Auth.prototype, r: typeof Repo.prototype, m: typeof ResMap.prototype, e: CoreFeatureEntitlementService) =>
        new SuperadminSubscriptionsOverviewSubscriptionCreateService(a, r, m, undefined, undefined, undefined, e),
      inject: [Auth, Repo, ResMap, CoreFeatureEntitlementService],
    },
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionUpdateService,
      useFactory: (a: typeof Auth.prototype, r: typeof Repo.prototype, m: typeof ResMap.prototype, e: CoreFeatureEntitlementService) =>
        new SuperadminSubscriptionsOverviewSubscriptionUpdateService(a, r, m, undefined, undefined, undefined, e),
      inject: [Auth, Repo, ResMap, CoreFeatureEntitlementService],
    },
    {
      provide: SuperadminSubscriptionsOverviewSubscriptionActionService,
      useFactory: (a: typeof Auth.prototype, r: typeof Repo.prototype, m: typeof ResMap.prototype, e: CoreFeatureEntitlementService) =>
        new SuperadminSubscriptionsOverviewSubscriptionActionService(a, r, m, undefined, undefined, undefined, e),
      inject: [Auth, Repo, ResMap, CoreFeatureEntitlementService],
    },
    {
      provide: SuperadminSubscriptionsOverviewBulkWhatsappDispatchService,
      useFactory: (a: typeof Auth.prototype, w: typeof WaRepo.prototype) =>
        new SuperadminSubscriptionsOverviewBulkWhatsappDispatchService(a, w),
      inject: [Auth, WaRepo],
    },
    SuperadminSubscriptionsOverviewOrchestratorService,
  ],
  exports: [SuperadminSubscriptionsOverviewOrchestratorService, Repo],
})
export class SubscriptionsOverviewModule {}
