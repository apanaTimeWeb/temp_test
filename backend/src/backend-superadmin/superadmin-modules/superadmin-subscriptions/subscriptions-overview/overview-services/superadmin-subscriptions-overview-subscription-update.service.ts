// RESPONSIBILITY: Application service for subscriptions-overview (subscription update): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository, SuperadminSubscriptionsOverviewResponseMapper, CoreIdempotencyPort, CoreAuditPort, CoreOutboxPort; owns no SQL (Rule 7).
// FLOW: SuperadminSubscriptionsOverviewCommandController | SuperadminSubscriptionsOverviewOrchestratorService -> SuperadminSubscriptionsOverviewSubscriptionUpdateService -> SuperadminSubscriptionsOverviewAuthorizationService | SuperadminSubscriptionsOverviewSearchRepository | SuperadminSubscriptionsOverviewResponseMapper | CoreIdempotencyPort | CoreAuditPort | CoreOutboxPort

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
  toStorageBillingCycle,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-read-model.domain.js';
import { SuperadminSubscriptionsOverviewUpdateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-update-request.dto.js';
import {
  SuperadminSubscriptionsOverviewConflictException,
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
 * superadmin-subscriptions-overview-subscription-update.service implementation.
 */
@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionUpdateService {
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
    const run = async (): Promise<SuperadminSubscriptionsOverviewCommandResponseDto> => {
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

      await this.repository.save(updated);
      await this.repository.appendHistory({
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

      if (this.audit) {
        await this.audit.record({
          actor,
          operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
          resourceId: existing.id,
          payload: { revision: nextRevision, mrr: nextMrr },
        });
      }
      if (this.outbox) {
        await this.outbox.publish(
          SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
          existing.id,
          { revision: nextRevision },
        );
      }

      return this.responseMapper.toCommandResponse({
        operation: 'update',
        subscription: updated,
        idempotencyKey: key,
        eventType: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
      });
    };
    return this.idempotency ? this.idempotency.execute(key, 'subscriptions.overview.update', run) : run();
  }
}
