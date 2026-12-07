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
  toStorageBillingCycle,
} from '../overview-domain/superadmin-subscriptions-overview-read-model.domain.ts';
import type { SuperadminSubscriptionsOverviewCommandResponseDto } from '../overview-dto/superadmin-subscriptions-overview-command-response.dto.ts';
import { SuperadminSubscriptionsOverviewUpdateRequestSchema } from '../overview-dto/superadmin-subscriptions-overview-subscription-update-request.dto.ts';
import {
  SuperadminSubscriptionsOverviewConflictException,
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
export class SuperadminSubscriptionsOverviewSubscriptionUpdateService {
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
    subscriptionId: string,
    rawInput: unknown,
    idempotencyKey?: string,
  ): Promise<SuperadminSubscriptionsOverviewCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.UPDATE);
    if (!subscriptionId || subscriptionId.trim().length === 0) {
      throw new SuperadminSubscriptionsOverviewValidationException(
        'SUBSCRIPTIONS.OVERVIEW.ID_REQUIRED',
      );
    }

    const parsed = SuperadminSubscriptionsOverviewUpdateRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSubscriptionsOverviewValidationException(parsed.error.message);
    }

    const input = parsed.data;
    const key = idempotencyKey?.trim() || `${subscriptionId}:${randomUUID()}`;
    const runner = this.idempotency ?? this.stubs.idempotency;

    return runner.execute(key, 'subscriptions.overview.update', async () => {
      const existing = await this.repository.findById(subscriptionId.trim());
      if (!existing) {
        throw new SuperadminSubscriptionsOverviewNotFoundException(subscriptionId);
      }
      if (
        typeof input.expectedRevision === 'number' &&
        input.expectedRevision !== existing.revision
      ) {
        throw new SuperadminSubscriptionsOverviewConflictException(
          `SUBSCRIPTIONS.OVERVIEW.REVISION_MISMATCH:expected=${input.expectedRevision}:actual=${existing.revision}`,
        );
      }

      const nextCycle = input.cycle ? toStorageBillingCycle(input.cycle) : existing.billingCycle;
      const nextMrr = typeof input.mrr === 'number' ? Math.round(input.mrr * 100) / 100 : existing.mrr;
      const nextRevision = existing.revision + 1;
      const now = new Date().toISOString();

      const updated: SuperadminSubscriptionViewRecord = Object.freeze({
        ...existing,
        planName: input.plan ?? existing.planName,
        billingCycle: nextCycle,
        displayCycle: toDisplayBillingCycle(nextCycle),
        mrr: nextMrr,
        recurringAmountMinor: String(Math.round(nextMrr * 100)),
        currency: existing.currency ?? 'INR',
        gracePeriodDays: input.gracePeriodDays ?? existing.gracePeriodDays,
        autoRenewal: input.autoRenewal ?? existing.autoRenewal,
        discountPercent:
          typeof input.discountPercent === 'number'
            ? input.discountPercent
            : existing.discountPercent,
        branchesCount: input.branchesCount ?? existing.branchesCount,
        revision: nextRevision,
        updatedAt: now,
      });

      this.repository.save(updated);
      this.repository.appendHistory({
        id: randomUUID(),
        subscriptionId: existing.id,
        actorId: actor.actorId,
        operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
        previousStatus: existing.status,
        nextStatus: updated.status,
        reason: null,
        revision: nextRevision,
        occurredAt: now,
      });

      await (this.audit ?? this.stubs.audit).record({
        actor,
        operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
        resourceId: existing.id,
        payload: { revision: nextRevision, mrr: nextMrr },
      });
      await (this.outbox ?? this.stubs.outbox).publish(
        SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
        existing.id,
        { revision: nextRevision },
      );

      return this.responseMapper.toCommandResponse({
        operation: 'update',
        subscription: updated,
        idempotencyKey: key,
        eventType: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
      });
    });
  }
}
