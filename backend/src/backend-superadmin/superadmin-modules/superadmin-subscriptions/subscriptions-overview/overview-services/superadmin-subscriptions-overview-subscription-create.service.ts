import { Injectable, Optional } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  createInMemoryCoreStubs,
  type CoreAuditPort,
  type CoreIdempotencyPort,
  type CoreOutboxPort,
} from '../contracts/core-contracts.stub.ts';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '../overview-constants/superadmin-subscriptions-overview-constants.ts';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS } from '../overview-constants/superadmin-subscriptions-overview-events.constants.ts';
import {
  toDisplayBillingCycle,
  toDisplaySubscriptionStatus,
  toStorageBillingCycle,
} from '../overview-domain/superadmin-subscriptions-overview-read-model.domain.ts';
import type { SuperadminSubscriptionsOverviewCommandResponseDto } from '../overview-dto/superadmin-subscriptions-overview-command-response.dto.ts';
import { SuperadminSubscriptionsOverviewCreateRequestSchema } from '../overview-dto/superadmin-subscriptions-overview-subscription-create-request.dto.ts';
import { SuperadminSubscriptionsOverviewValidationException } from '../overview-exceptions/superadmin-subscriptions-overview-exceptions.ts';
import { SuperadminSubscriptionsOverviewResponseMapper } from '../overview-mappers/superadmin-subscriptions-overview-response.mapper.ts';
import { SuperadminSubscriptionsOverviewSearchRepository } from '../overview-repositories/superadmin-subscriptions-overview-search.repository.ts';
import type {
  SuperadminActorContext,
  SuperadminSubscriptionViewRecord,
} from '../overview-types/superadmin-subscriptions-overview-types.ts';
import { SuperadminSubscriptionsOverviewAuthorizationService } from './superadmin-subscriptions-overview-authorization.service.ts';

@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionCreateService {
  private readonly stubs = createInMemoryCoreStubs();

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
    const runner = this.idempotency ?? this.stubs.idempotency;

    return runner.execute(key, 'subscriptions.overview.create', async () => {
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

      this.repository.save(record);
      this.repository.appendHistory({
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

      await (this.audit ?? this.stubs.audit).record({
        actor,
        operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
        resourceId: id,
        payload: { tenant: input.tenant, plan: input.plan, status, mrr },
      });
      await (this.outbox ?? this.stubs.outbox).publish(
        SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
        id,
        { revision: 0, status },
      );

      return this.responseMapper.toCommandResponse({
        operation: 'create',
        subscription: record,
        idempotencyKey: key,
        eventType: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
      });
    });
  }
}
