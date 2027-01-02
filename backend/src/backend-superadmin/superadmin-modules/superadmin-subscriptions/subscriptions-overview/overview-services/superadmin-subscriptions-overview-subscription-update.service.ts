// RESPONSIBILITY: Application service for subscriptions-overview (update): validates revision and atomically persists via OverviewQueryStoragePort.
// FLOW: CommandController -> UpdateService -> OverviewQueryStoragePort -> PostgreSQL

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
  toStorageBillingCycle,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-read-model.domain.js';
import { SuperadminSubscriptionsOverviewUpdateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-update-request.dto.js';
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
export class SuperadminSubscriptionsOverviewSubscriptionUpdateService {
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
      throw new SuperadminSubscriptionsOverviewValidationException(
        formatSafeValidationCode('SUBSCRIPTIONS.OVERVIEW.INVALID_UPDATE', parsed.error.issues),
      );
    }

    const input = parsed.data;
    const key = idempotencyKey?.trim() || `${subscriptionId}:${randomUUID()}`;
    const run = async (): Promise<SuperadminSubscriptionsOverviewCommandResponseDto> => {
      const existing = await this.repository.findById(subscriptionId.trim());
      if (!existing) {
        throw new SuperadminSubscriptionsOverviewNotFoundException(subscriptionId);
      }
      if (existing.status === 'CANCELLED' || existing.status === 'EXPIRED') {
        throw new SuperadminSubscriptionsOverviewConflictException(
          `SUBSCRIPTIONS.OVERVIEW.TERMINAL_STATUS:${existing.status}`,
        );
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
      const cycleMonthsBig = BigInt(getCycleMonths(nextCycle));
      const mrrOrCycleChanged = typeof input.mrr === 'number' || Boolean(input.cycle);
      const nextMrrMinor = typeof input.mrr === 'number' ? majorToMinorBigInt(input.mrr) : majorToMinorBigInt(existing.mrr);
      const nextMrr = minorToMajor(nextMrrMinor);
      const nextPlanName = input.plan ?? existing.planName;
      if (
        nextPlanName.trim().toLowerCase() !== existing.planName.trim().toLowerCase() &&
        this.repository.checkPlanDowngradeQuotasAsync
      ) {
        await this.repository.checkPlanDowngradeQuotasAsync({
          libraryId: existing.libraryId,
          planName: nextPlanName,
        });
      }
      const nextRevision = existing.revision + 1;
      const now = new Date().toISOString();
      const isNoMoneyStatus = existing.status === 'DRAFT' || existing.status === 'TRIAL';

      const updated: SuperadminSubscriptionViewRecord = Object.freeze({
        ...existing,
        planName: nextPlanName,
        billingCycle: nextCycle,
        displayCycle: toDisplayBillingCycle(nextCycle),
        mrr: nextMrr,
        recurringAmountMinor: isNoMoneyStatus
          ? null
          : (!mrrOrCycleChanged && existing.recurringAmountMinor && existing.recurringAmountMinor !== '0')
            ? existing.recurringAmountMinor
            : (nextMrrMinor * cycleMonthsBig).toString(),
        currency: isNoMoneyStatus ? null : (existing.currency ?? 'INR'),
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

      const historyEntry: SuperadminSubscriptionHistoryEntry = {
        id: randomUUID(),
        subscriptionId: existing.id,
        actorId: actor.actorId,
        operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
        previousStatus: existing.status,
        nextStatus: updated.status,
        reason: null,
        revision: nextRevision,
        occurredAt: now,
      };

      const auditPayload = { revision: nextRevision, mrr: nextMrr, plan: updated.planName };

      if (this.repository.commitMutationWithHistoryAsync) {
        await this.repository.commitMutationWithHistoryAsync({
          actor,
          record: updated,
          history: historyEntry,
          operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
          eventType: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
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
          operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
          resourceId: existing.id,
          payload: auditPayload,
        });
      }
      if (this.outbox) {
        await this.outbox.publish(
          SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_UPDATED,
          existing.id,
          auditPayload,
        );
      }

      if (this.entitlements) {
        await this.entitlements.invalidateTenant(updated.libraryId);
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
