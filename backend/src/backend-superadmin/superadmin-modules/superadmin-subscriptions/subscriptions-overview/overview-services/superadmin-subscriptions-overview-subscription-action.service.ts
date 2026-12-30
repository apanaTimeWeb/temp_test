// RESPONSIBILITY: Application service for subscriptions-overview (action): validates lifecycle action and atomically persists via OverviewQueryStoragePort.
// FLOW: CommandController -> ActionService -> OverviewQueryStoragePort -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';

import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-events.constants.js';
import {
  getCycleMonths,
  majorToMinorBigInt,
  minorToMajor,
  toDisplayBillingCycle,
  toDisplaySubscriptionStatus,
  toLifecycleSubscriptionStatus,
  toStorageBillingCycle,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-read-model.domain.js';
import { SuperadminSubscriptionsOverviewActionRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-action-request.dto.js';
import {
  SuperadminSubscriptionsOverviewConflictException,
  SuperadminSubscriptionsOverviewNotFoundException,
  SuperadminSubscriptionsOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';
import { formatSafeValidationCode } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.helpers.js';

import type { SuperadminSubscriptionsOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-command-response.dto.js';
import type {
  CoreAuditPort,
  CoreIdempotencyPort,
  CoreOutboxPort,
  OverviewQueryStoragePort,
  SuperadminActorContext,
  SuperadminSubscriptionHistoryEntry,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionActionService {
  constructor(
    private readonly auth: SuperadminSubscriptionsOverviewAuthorizationService,
    private readonly repository: OverviewQueryStoragePort,
    private readonly responseMapper: SuperadminSubscriptionsOverviewResponseMapper,
    @Optional() private readonly idempotency?: CoreIdempotencyPort,
    @Optional() private readonly audit?: CoreAuditPort,
    @Optional() private readonly outbox?: CoreOutboxPort,
    @Optional() @Inject(CoreFeatureEntitlementService) private readonly entitlements?: CoreFeatureEntitlementService,
  ) {}

  async execute(
    actor: SuperadminActorContext,
    rawInput: unknown,
    idempotencyKey?: string,
  ): Promise<SuperadminSubscriptionsOverviewCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.ACTION);
    const parsed = SuperadminSubscriptionsOverviewActionRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSubscriptionsOverviewValidationException(
        formatSafeValidationCode('SUBSCRIPTIONS.OVERVIEW.INVALID_ACTION', parsed.error.issues),
      );
    }

    const input = parsed.data;
    const key = idempotencyKey?.trim() || `${input.subscriptionId}:${input.status}:${randomUUID()}`;
    const run = async (): Promise<SuperadminSubscriptionsOverviewCommandResponseDto> => {
      const existing = await this.repository.findById(input.subscriptionId);
      if (!existing) {
        throw new SuperadminSubscriptionsOverviewNotFoundException(input.subscriptionId);
      }
      if (
        typeof input.expectedRevision === 'number' &&
        input.expectedRevision !== existing.revision
      ) {
        throw new SuperadminSubscriptionsOverviewConflictException(
          `SUBSCRIPTIONS.OVERVIEW.REVISION_MISMATCH:expected=${input.expectedRevision}:actual=${existing.revision}`,
        );
      }

      const nextStatus = toLifecycleSubscriptionStatus(input.status);
      if (existing.status === 'CANCELLED' && nextStatus !== 'CANCELLED') {
        throw new SuperadminSubscriptionsOverviewConflictException(
          `SUBSCRIPTIONS.OVERVIEW.INVALID_STATE_TRANSITION:${existing.status}->${nextStatus}`,
        );
      }
      if (existing.status === 'EXPIRED' && (nextStatus === 'DRAFT' || nextStatus === 'TRIAL')) {
        throw new SuperadminSubscriptionsOverviewConflictException(
          `SUBSCRIPTIONS.OVERVIEW.INVALID_STATE_TRANSITION:${existing.status}->${nextStatus}`,
        );
      }
      const nextCycle = toStorageBillingCycle(input.cycle);
      const cycleMonthsBig = BigInt(getCycleMonths(nextCycle));
      const nextMrrMinor = majorToMinorBigInt(input.mrr);
      if (
        input.plan.trim().toLowerCase() !== existing.planName.trim().toLowerCase() &&
        nextStatus !== 'CANCELLED' &&
        nextStatus !== 'EXPIRED' &&
        this.repository.checkPlanDowngradeQuotasAsync
      ) {
        await this.repository.checkPlanDowngradeQuotasAsync({
          libraryId: existing.libraryId,
          planName: input.plan,
        });
      }
      const nextRevision = existing.revision + 1;
      const now = new Date().toISOString();

      const resolvedRenewalDate =
        typeof input.renewalDate === 'string' && input.renewalDate.trim().length > 0
          ? input.renewalDate.trim()
          : existing.renewalDate;
      const resolvedExpiresAt =
        typeof input.renewalDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.renewalDate.trim())
          ? (() => {
              const startMs = Date.parse(existing.startsAt);
              const candidateIso = `${input.renewalDate.trim()}T23:59:59.999Z`;
              return Number.isNaN(startMs) || Date.parse(candidateIso) > startMs
                ? candidateIso
                : existing.expiresAt;
            })()
          : existing.expiresAt;

      const updated: SuperadminSubscriptionViewRecord = Object.freeze({
        ...existing,
        planName: input.plan,
        billingCycle: nextCycle,
        displayCycle: toDisplayBillingCycle(nextCycle),
        mrr: minorToMajor(nextMrrMinor),
        recurringAmountMinor: nextStatus === 'DRAFT' || nextStatus === 'TRIAL' ? null : (nextMrrMinor * cycleMonthsBig).toString(),
        currency: nextStatus === 'DRAFT' || nextStatus === 'TRIAL' ? null : (existing.currency ?? 'INR'),
        status: nextStatus,
        displayStatus: toDisplaySubscriptionStatus(nextStatus),
        expiresAt: resolvedExpiresAt,
        renewalDate: resolvedRenewalDate,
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

      const historyEntry: SuperadminSubscriptionHistoryEntry = {
        id: randomUUID(),
        subscriptionId: existing.id,
        actorId: actor.actorId,
        operation: eventType,
        previousStatus: existing.status,
        nextStatus,
        reason: input.reason ?? null,
        revision: nextRevision,
        occurredAt: now,
      };

      const auditPayload = {
        previousStatus: existing.status,
        nextStatus,
        reason: input.reason ?? null,
        revision: nextRevision,
      };

      if (this.repository.commitMutationWithHistoryAsync) {
        await this.repository.commitMutationWithHistoryAsync({
          actor,
          record: updated,
          history: historyEntry,
          operation: eventType,
          eventType,
          auditPayload,
          expectedRevision: existing.revision,
        });
      } else {
        await this.repository.save(updated);
        await this.repository.appendHistory(historyEntry);
      }

      if (this.audit) {
        await this.audit.record({
          actor,
          operation: eventType,
          resourceId: existing.id,
          payload: auditPayload,
        });
      }
      if (this.outbox) {
        await this.outbox.publish(eventType, existing.id, {
          revision: nextRevision,
          nextStatus,
        });
      }

      if (this.entitlements) {
        await this.entitlements.invalidateTenant(updated.libraryId);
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
