// RESPONSIBILITY: Application service for subscriptions-overview (subscription action): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository, SuperadminSubscriptionsOverviewResponseMapper, CoreIdempotencyPort, CoreAuditPort, CoreOutboxPort; owns no SQL (Rule 7).
// FLOW: SuperadminSubscriptionsOverviewCommandController | SuperadminSubscriptionsOverviewOrchestratorService -> SuperadminSubscriptionsOverviewSubscriptionActionService -> SuperadminSubscriptionsOverviewAuthorizationService | SuperadminSubscriptionsOverviewSearchRepository | SuperadminSubscriptionsOverviewResponseMapper | CoreIdempotencyPort | CoreAuditPort | CoreOutboxPort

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
  toLifecycleSubscriptionStatus,
  toStorageBillingCycle,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-read-model.domain.js';
import { SuperadminSubscriptionsOverviewActionRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-action-request.dto.js';
import {
  SuperadminSubscriptionsOverviewNotFoundException,
  SuperadminSubscriptionsOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';

import type { SuperadminSubscriptionsOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-command-response.dto.js';
import type {
  SuperadminActorContext,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

/**
 * superadmin-subscriptions-overview-subscription-action.service implementation.
 */
@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionActionService {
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
    const run = async (): Promise<SuperadminSubscriptionsOverviewCommandResponseDto> => {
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

      await this.repository.save(updated);
      await this.repository.appendHistory({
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

      if (this.audit) {
        await this.audit.record({
          actor,
          operation: eventType,
          resourceId: existing.id,
          payload: { previousStatus: existing.status, nextStatus, reason: input.reason ?? null },
        });
      }
      if (this.outbox) {
        await this.outbox.publish(eventType, existing.id, {
          revision: nextRevision,
          nextStatus,
        });
      }

      return this.responseMapper.toCommandResponse({
        operation: 'action',
        subscription: updated,
        idempotencyKey: key,
        eventType,
      });
    };
    return this.idempotency ? this.idempotency.execute(key, 'subscriptions.overview.action', run) : run();
  }
}
