import { Injectable } from '@nestjs/common';
import type { SubscriptionSnapshot } from '../overview-domain/superadmin-subscriptions-overview-subscription.domain.ts';
import {
  toDisplayBillingCycle,
  toDisplaySubscriptionStatus,
} from '../overview-domain/superadmin-subscriptions-overview-read-model.domain.ts';
import type { SuperadminSubscriptionViewRecord } from '../overview-types/superadmin-subscriptions-overview-types.ts';

@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionMapper {
  toViewRecord(
    snapshot: SubscriptionSnapshot,
    extras?: { branchesCount?: number; updatedAt?: string },
  ): SuperadminSubscriptionViewRecord {
    const recurringMinor = snapshot.recurringAmountMinor ? Number(snapshot.recurringAmountMinor) : 0;
    const mrr = Number.isFinite(recurringMinor) ? Math.round((recurringMinor / 100) * 100) / 100 : 0;
    const discountPercent = snapshot.discountPercent ? Number(snapshot.discountPercent) : null;

    return Object.freeze({
      id: snapshot.id,
      libraryId: snapshot.libraryId,
      planId: snapshot.planId,
      libraryName: snapshot.libraryName,
      planName: snapshot.planName,
      status: snapshot.status,
      displayStatus: toDisplaySubscriptionStatus(snapshot.status),
      billingCycle: snapshot.billingCycle,
      displayCycle: toDisplayBillingCycle(snapshot.billingCycle),
      mrr,
      recurringAmountMinor: snapshot.recurringAmountMinor,
      currency: snapshot.currency,
      startsAt: snapshot.startsAt,
      expiresAt: snapshot.expiresAt,
      renewalDate: snapshot.renewalDate,
      gracePeriodDays: snapshot.gracePeriodDays,
      autoRenewal: snapshot.autoRenewal ?? true,
      discountPercent,
      branchesCount: extras?.branchesCount ?? 1,
      revision: snapshot.revision,
      updatedAt: extras?.updatedAt ?? snapshot.startsAt,
    });
  }
}
