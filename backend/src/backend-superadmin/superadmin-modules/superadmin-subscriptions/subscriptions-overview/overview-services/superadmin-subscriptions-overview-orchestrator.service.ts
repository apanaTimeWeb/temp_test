// RESPONSIBILITY: Application service for subscriptions-overview (orchestrator): orchestrates SuperadminSubscriptionsOverviewSubscriptionListQueryService, SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService, SuperadminSubscriptionsOverviewSubscriptionCreateService, SuperadminSubscriptionsOverviewSubscriptionUpdateService, SuperadminSubscriptionsOverviewSubscriptionActionService, SuperadminSubscriptionsOverviewSubscriptionHistoryService; owns no SQL (Rule 7).
// FLOW: registered in subscriptions-overview.module.ts -> SuperadminSubscriptionsOverviewOrchestratorService -> SuperadminSubscriptionsOverviewSubscriptionListQueryService | SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService | SuperadminSubscriptionsOverviewSubscriptionCreateService | SuperadminSubscriptionsOverviewSubscriptionUpdateService | SuperadminSubscriptionsOverviewSubscriptionActionService | SuperadminSubscriptionsOverviewSubscriptionHistoryService

import { Injectable } from '@nestjs/common';

import { SuperadminSubscriptionsOverviewSubscriptionActionService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-action.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-create.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-history.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-list-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-update.service.js';

import type { SuperadminActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

/**
 * superadmin-subscriptions-overview-orchestrator.service implementation.
 */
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

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(actor: SuperadminActorContext, filter: unknown) {
    return this.listQuery.execute(actor, filter);
  }

  /**
   * @description Executes detail operation.
   * @returns Operation result.
   */
  detail(actor: SuperadminActorContext, subscriptionId: string) {
    return this.listQuery.findDetail(actor, subscriptionId);
  }

  /**
   * @description Executes summary operation.
   * @returns Operation result.
   */
  summary(actor: SuperadminActorContext) {
    return this.summaryQuery.execute(actor);
  }

  /**
   * @description Executes create operation.
   * @returns Operation result.
   */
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

  /**
   * @description Executes applyAction operation.
   * @returns Operation result.
   */
  applyAction(actor: SuperadminActorContext, input: unknown, idempotencyKey?: string) {
    return this.actionService.execute(actor, input, idempotencyKey);
  }

  /**
   * @description Executes history operation.
   * @returns Operation result.
   */
  history(actor: SuperadminActorContext, input: unknown) {
    return this.historyService.execute(actor, input);
  }
}
