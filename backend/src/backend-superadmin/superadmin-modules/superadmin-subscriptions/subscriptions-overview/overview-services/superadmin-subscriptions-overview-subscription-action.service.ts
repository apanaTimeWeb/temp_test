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
  toLifecycleSubscriptionStatus,
  toStorageBillingCycle,
} from '../overview-domain/superadmin-subscriptions-overview-read-model.domain.ts';
import type { SuperadminSubscriptionsOverviewCommandResponseDto } from '../overview-dto/superadmin-subscriptions-overview-command-response.dto.ts';
import { SuperadminSubscriptionsOverviewActionRequestSchema } from '../overview-dto/superadmin-subscriptions-overview-subscription-action-request.dto.ts';
import {
  SuperadminSubscriptionsOverviewNotFoundException,
  SuperadminSubscriptionsOverviewValidationException,
} from '../overview-exceptions/superadmin-subscriptions-overview-exceptions.ts';
import { SuperadminSubscriptionsOverviewResponseMapper } from '../overview-mappers/superadmin-subscriptions-overview-response.mapper.ts';
import { SuperadminSubscriptionsOverviewSearchRepository } from '../overview-repositories/superadmin-subscriptions-overview-search.repository.ts';
import type {
  SuperadminActorContext,
  SuperadminSubscriptionViewRecord,
} from '../overview-types/superadmin-subscriptions-overview-types.ts';
import { SuperadminSubscriptionsOverviewAuthorizationService } from './superadmin-subscriptions-overview-authorization.service.ts';

@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionActionService {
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
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.ACTION);
    const parsed = SuperadminSubscriptionsOverviewActionRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSubscriptionsOverviewValidationException(parsed.error.message);
    }

    const input = parsed.data;
    const key = idempotencyKey?.trim() || `${input.subscriptionId}:${input.status}:${randomUUID()}`;
    const runner = this.idempotency ?? this.stubs.idempotency;

    return runner.execute(key, 'subscriptions.overview.action', async () => {
      const existing = await this.repository.findById(input.subscriptionId);
      if (!existing) {
        throw new SuperadminSubscriptionsOverviewNotFoundException(input.subscriptionId);
      }

      const nextStatus = toLifecycleSubscriptionStatus(input.status);
      const nextCycle = toStorageBillingCycle(input.cycle);
      const nextRevision = existing.revision + 1;
      const now = new Date().toISOString();

      const updated: SuperadminSubscriptionViewRecord = Object.freeze({
        ...existing,
        planName: input.plan,
        billingCycle: nextCycle,
        displayCycle: toDisplayBillingCycle(nextCycle),
        mrr: Math.round(input.mrr * 100) / 100,
        recurringAmountMinor: String(Math.round(input.mrr * 100)),
        currency: existing.currency ?? 'INR',
        status: nextStatus,
        displayStatus: toDisplaySubscriptionStatus(nextStatus),
        gracePeriodDays: input.gracePeriodDays,
        autoRenewal: input.autoRenewal,
        discountPercent:
          typeof input.discountPercent === 'number'
            ? input.discountPercent
            : existing.discountPercent,
        revision: nextRevision,
        updatedAt: now,
      });

      const eventType =
        nextStatus === 'SUSPENDED'
          ? SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_SUSPENDED
          : nextStatus === 'CANCELLED'
            ? SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CANCELLED
            : SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_ACTION_APPLIED;

      this.repository.save(updated);
      this.repository.appendHistory({
        id: randomUUID(),
        subscriptionId: existing.id,
        actorId: actor.actorId,
        operation: eventType,
        previousStatus: existing.status,
        nextStatus,
        reason: input.reason ?? null,
        revision: nextRevision,
        occurredAt: now,
      });

      await (this.audit ?? this.stubs.audit).record({
        actor,
        operation: eventType,
        resourceId: existing.id,
        payload: { previousStatus: existing.status, nextStatus, reason: input.reason ?? null },
      });
      await (this.outbox ?? this.stubs.outbox).publish(eventType, existing.id, {
        revision: nextRevision,
        nextStatus,
      });

      return this.responseMapper.toCommandResponse({
        operation: 'action',
        subscription: updated,
        idempotencyKey: key,
        eventType,
      });
    });
  }
}
