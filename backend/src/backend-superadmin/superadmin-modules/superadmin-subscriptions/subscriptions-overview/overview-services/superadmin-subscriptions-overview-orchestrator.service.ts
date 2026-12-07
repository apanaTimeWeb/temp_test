import { Injectable } from '@nestjs/common';
import type { SuperadminActorContext } from '../overview-types/superadmin-subscriptions-overview-types.ts';
import { SuperadminSubscriptionsOverviewSubscriptionActionService } from './superadmin-subscriptions-overview-subscription-action.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from './superadmin-subscriptions-overview-subscription-create.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from './superadmin-subscriptions-overview-subscription-history.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from './superadmin-subscriptions-overview-subscription-list-query.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from './superadmin-subscriptions-overview-subscription-summary-query.service.ts';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from './superadmin-subscriptions-overview-subscription-update.service.ts';

@Injectable()
export class SuperadminSubscriptionsOverviewOrchestratorService {
  constructor(
    private readonly listQuery: SuperadminSubscriptionsOverviewSubscriptionListQueryService,
    private readonly summaryQuery: SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService,
    private readonly createService: SuperadminSubscriptionsOverviewSubscriptionCreateService,
    private readonly updateService: SuperadminSubscriptionsOverviewSubscriptionUpdateService,
    private readonly actionService: SuperadminSubscriptionsOverviewSubscriptionActionService,
    private readonly historyService: SuperadminSubscriptionsOverviewSubscriptionHistoryService,
  ) {}

  list(actor: SuperadminActorContext, filter: unknown) {
    return this.listQuery.execute(actor, filter);
  }

  detail(actor: SuperadminActorContext, subscriptionId: string) {
    return this.listQuery.findDetail(actor, subscriptionId);
  }

  summary(actor: SuperadminActorContext) {
    return this.summaryQuery.execute(actor);
  }

  create(actor: SuperadminActorContext, input: unknown, idempotencyKey?: string) {
    return this.createService.execute(actor, input, idempotencyKey);
  }

  update(
    actor: SuperadminActorContext,
    subscriptionId: string,
    input: unknown,
    idempotencyKey?: string,
  ) {
    return this.updateService.execute(actor, subscriptionId, input, idempotencyKey);
  }

  applyAction(actor: SuperadminActorContext, input: unknown, idempotencyKey?: string) {
    return this.actionService.execute(actor, input, idempotencyKey);
  }

  history(actor: SuperadminActorContext, input: unknown) {
    return this.historyService.execute(actor, input);
  }
}
