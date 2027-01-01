// RESPONSIBILITY: Application service for subscriptions-overview (create): validates, builds view record, and atomically commits via OverviewQueryStoragePort.
// FLOW: CommandController -> CreateService -> OverviewQueryStoragePort -> PostgreSQL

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
  toStorageBillingCycle,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-read-model.domain.js';
import { SuperadminSubscriptionsOverviewCreateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-create-request.dto.js';
import { SuperadminSubscriptionsOverviewValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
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
export class SuperadminSubscriptionsOverviewSubscriptionCreateService {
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
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.CREATE);
    const parsed = SuperadminSubscriptionsOverviewCreateRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSubscriptionsOverviewValidationException(
        formatSafeValidationCode('SUBSCRIPTIONS.OVERVIEW.INVALID_CREATE', parsed.error.issues),
      );
    }

    const input = parsed.data;
    const key = idempotencyKey?.trim() || randomUUID();
    const run = async (): Promise<SuperadminSubscriptionsOverviewCommandResponseDto> => {
      const now = new Date().toISOString();
      const status = input.isTrial ? 'TRIAL' : 'ACTIVE';
      const billingCycle = toStorageBillingCycle(input.cycle);
      const cycleMonths = getCycleMonths(billingCycle);
      const cycleMonthsBig = BigInt(cycleMonths);
      const id = randomUUID();
      const baseMrrMinor = majorToMinorBigInt(input.customPrice);
      const baseMrr = minorToMajor(baseMrrMinor);
      const baseCycleMinor = baseMrrMinor * cycleMonthsBig;
      const baseCycleMajor = minorToMajor(baseCycleMinor);
      let cycleNetMinor = baseCycleMinor;
      let mrr = baseMrr;
      let discountPercent: number | null = null;
      let appliedCouponNote: string | null = null;
      let appliedCouponCode: string | undefined;
      const expectedCurrency = 'INR';

      if (input.couponCode?.trim() && !input.isTrial) {
        const cleanCoupon = input.couponCode.trim().toUpperCase();
        if (this.repository.validatePromotionAsync) {
          const quote = await this.repository.validatePromotionAsync(cleanCoupon, baseCycleMajor, input.planId, expectedCurrency);
          cycleNetMinor = majorToMinorBigInt(quote.finalAmountRupees);
          mrr = minorToMajor((cycleNetMinor + cycleMonthsBig / 2n) / cycleMonthsBig);
          discountPercent = quote.effectiveDiscountPercent > 0 ? quote.effectiveDiscountPercent : null;
          appliedCouponNote = `Coupon applied: ${quote.code} (-${quote.effectiveDiscountPercent}%)`;
          appliedCouponCode = quote.code;
        } else {
          throw new SuperadminSubscriptionsOverviewValidationException(
            'SUBSCRIPTIONS.OVERVIEW.PROMOTION_LOOKUP_UNAVAILABLE',
          );
        }
      }

      const recurringAmountMinor = input.isTrial ? null : cycleNetMinor.toString();
      const currency = input.isTrial ? null : expectedCurrency;

      const startsAtIso = input.startsAt ?? now;
      const computedRenewalDate = (() => {
        if (input.isTrial) return input.expiresAt ? input.expiresAt.slice(0, 10) : null;
        if (input.expiresAt && /^\d{4}-\d{2}-\d{2}/.test(input.expiresAt)) return input.expiresAt.slice(0, 10);
        const start = new Date(startsAtIso);
        if (Number.isNaN(start.getTime())) return null;
        const targetMonth = start.getUTCMonth() + cycleMonths;
        const targetYear = start.getUTCFullYear() + Math.floor(targetMonth / 12);
        const normMonth = ((targetMonth % 12) + 12) % 12;
        const lastDay = new Date(Date.UTC(targetYear, normMonth + 1, 0)).getUTCDate();
        const target = new Date(Date.UTC(targetYear, normMonth, Math.min(start.getUTCDate(), lastDay)));
        return target.toISOString().slice(0, 10);
      })();

      const record: SuperadminSubscriptionViewRecord = Object.freeze({
        id,
        libraryId: input.libraryId ?? '',
        planId: input.planId ?? '',
        libraryName: input.tenant,
        planName: input.plan,
        status,
        displayStatus: toDisplaySubscriptionStatus(status),
        billingCycle,
        displayCycle: toDisplayBillingCycle(billingCycle),
        mrr,
        recurringAmountMinor,
        currency,
        startsAt: startsAtIso,
        expiresAt: input.expiresAt ?? (computedRenewalDate ? `${computedRenewalDate}T23:59:59.999Z` : null),
        renewalDate: computedRenewalDate,
        gracePeriodDays: 7,
        autoRenewal: !input.isTrial,
        discountPercent,
        branchesCount: input.branchesCount,
        revision: 0,
        updatedAt: now,
      });

      const historyEntry: SuperadminSubscriptionHistoryEntry = {
        id: randomUUID(),
        subscriptionId: id,
        actorId: actor.actorId,
        operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
        previousStatus: null,
        nextStatus: status,
        reason: appliedCouponNote,
        revision: 0,
        occurredAt: now,
      };

      const auditPayload = { tenant: input.tenant, plan: input.plan, status, mrr };

      if (this.repository.commitMutationWithHistoryAsync) {
        await this.repository.commitMutationWithHistoryAsync({
          actor,
          record,
          history: historyEntry,
          operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
          eventType: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
          auditPayload,
          ...(appliedCouponCode ? { couponCode: appliedCouponCode, idempotencyKey: key, basePriceMajor: baseCycleMajor } : {}),
        });
      } else {
        await this.repository.save(record);
        await this.repository.appendHistory(historyEntry);
      }

      if (this.audit) {
        await this.audit.record({
          actor,
          operation: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
          resourceId: id,
          payload: auditPayload,
        });
      }
      if (this.outbox) {
        await this.outbox.publish(
          SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS.SUBSCRIPTION_CREATED,
          id,
          { revision: 0, status },
        );
      }

      if (this.entitlements && record.libraryId) {
        await this.entitlements.invalidateTenant(record.libraryId);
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
