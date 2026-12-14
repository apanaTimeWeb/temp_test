// RESPONSIBILITY: Application service for subscriptions-overview (subscription create): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository, SuperadminSubscriptionsOverviewResponseMapper, CoreIdempotencyPort, CoreAuditPort, CoreOutboxPort; owns no SQL (Rule 7).
// FLOW: SuperadminSubscriptionsOverviewCommandController | SuperadminSubscriptionsOverviewOrchestratorService -> SuperadminSubscriptionsOverviewSubscriptionCreateService -> SuperadminSubscriptionsOverviewAuthorizationService | SuperadminSubscriptionsOverviewSearchRepository | SuperadminSubscriptionsOverviewResponseMapper | CoreIdempotencyPort | CoreAuditPort | CoreOutboxPort

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import type {
  CoreAuditPort,
  CoreIdempotencyPort,
  CoreOutboxPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/contracts/core-contracts.stub.js';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-events.constants.js';
import {
  toDisplayBillingCycle,
  toDisplaySubscriptionStatus,
  toStorageBillingCycle,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-read-model.domain.js';
import { SuperadminSubscriptionsOverviewCreateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-create-request.dto.js';
import { SuperadminSubscriptionsOverviewValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';

import type { SuperadminSubscriptionsOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-command-response.dto.js';
import type {
  SuperadminActorContext,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

/**
 * superadmin-subscriptions-overview-subscription-create.service implementation.
 */
@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionCreateService {
  constructor(
    private readonly auth: SuperadminSubscriptionsOverviewAuthorizationService,
    private readonly repository: SuperadminSubscriptionsOverviewSearchRepository,
    private readonly responseMapper: SuperadminSubscriptionsOverviewResponseMapper,
    @Optional() private readonly idempotency?: CoreIdempotencyPort,
    @Optional() private readonly audit?: CoreAuditPort,
    @Optional() private readonly outbox?: CoreOutboxPort,
  ) {}

  async execute(
    actor: SuperadminActorContext,
    rawInput: unknown,
    idempotencyKey?: string,
  ): Promise<SuperadminSubscriptionsOverviewCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.CREATE);
    const parsed = SuperadminSubscriptionsOverviewCreateRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSubscriptionsOverviewValidationException(parsed.error.message);
    }

    const input = parsed.data;
    const key = idempotencyKey?.trim() || randomUUID();
    const run = async (): Promise<SuperadminSubscriptionsOverviewCommandResponseDto> => {
      const now = new Date().toISOString();
      const status = input.isTrial ? 'TRIAL' : 'ACTIVE';
      const billingCycle = toStorageBillingCycle(input.cycle);
      const id = randomUUID();
      const mrr = Math.round(input.customPrice * 100) / 100;
      const recurringAmountMinor = input.isTrial ? null : String(Math.round(mrr * 100));
      const currency = input.isTrial ? null : 'INR';

      const record: SuperadminSubscriptionViewRecord = Object.freeze({
        id,
        libraryId: input.libraryId ?? randomUUID(),
        planId: input.planId ?? randomUUID(),
        libraryName: input.tenant,
        planName: input.plan,
        status,
        displayStatus: toDisplaySubscriptionStatus(status),
        billingCycle,
        displayCycle: toDisplayBillingCycle(billingCycle),
        mrr,
        recurringAmountMinor,
        currency,
        startsAt: input.startsAt ?? now,
        expiresAt: input.expiresAt ?? null,
        renewalDate: null,
        gracePeriodDays: 7,
        autoRenewal: !input.isTrial,
        discountPercent: input.couponCode ? 10 : null,
        branchesCount: input.branchesCount,
        revision: 0,
        updatedAt: now,
      });

      await this.repository.save(record);
      await this.repository.appendHistory({
        id: randomUUID(),
        subscriptionId: id,
        actorId: actor.actorId,
        operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
        previousStatus: null,
        nextStatus: status,
        reason: input.couponCode ? `Coupon applied: ${input.couponCode}` : null,
        revision: 0,
        occurredAt: now,
      });

      if (this.audit) {
        await this.audit.record({
          actor,
          operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
          resourceId: id,
          payload: { tenant: input.tenant, plan: input.plan, status, mrr },
        });
      }
      if (this.outbox) {
        await this.outbox.publish(
          SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
          id,
          { revision: 0, status },
        );
      }

      return this.responseMapper.toCommandResponse({
        operation: 'create',
        subscription: record,
        idempotencyKey: key,
        eventType: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
      });
    };
    return this.idempotency ? this.idempotency.execute(key, 'subscriptions.overview.create', run) : run();
  }
}
