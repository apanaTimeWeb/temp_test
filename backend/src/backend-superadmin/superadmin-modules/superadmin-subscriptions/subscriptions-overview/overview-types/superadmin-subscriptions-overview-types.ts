// RESPONSIBILITY: Type definitions for subscriptions-overview.
// FLOW: SuperadminSubscriptionsOverviewAuthorizationService | SuperadminSubscriptionsOverviewCommandController | SuperadminSubscriptionsOverviewCommandResponseDto | SuperadminSubscriptionsOverviewOrchestratorService | +14 more -> superadmin-subscriptions-overview-types.ts

export type SubscriptionLifecycleStatus =
  | 'DRAFT'
  | 'TRIAL'
  | 'ACTIVE'
  | 'PAST_DUE'
  | 'GRACE_PERIOD'
  | 'SUSPENDED'
  | 'CANCELLED'
  | 'EXPIRED';

export type SubscriptionDisplayStatus =
  | 'Active'
  | 'Trial'
  | 'Past Due'
  | 'Grace Period'
  | 'Suspended'
  | 'Cancelled'
  | 'Expired';

export type SubscriptionBillingCycle = 'MONTHLY' | 'HALF_YEARLY' | 'YEARLY';
export type SubscriptionDisplayCycle = 'Monthly' | 'Yearly';

export interface SuperadminActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId: string;
  readonly ipAddress: string | null;
}

export interface SuperadminSubscriptionViewRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly planId: string;
  readonly libraryName: string;
  readonly planName: string;
  readonly status: SubscriptionLifecycleStatus;
  readonly displayStatus: SubscriptionDisplayStatus;
  readonly billingCycle: SubscriptionBillingCycle;
  readonly displayCycle: SubscriptionDisplayCycle;
  readonly mrr: number;
  readonly recurringAmountMinor: string | null;
  readonly currency: string | null;
  readonly startsAt: string;
  readonly expiresAt: string | null;
  readonly renewalDate: string | null;
  readonly gracePeriodDays: number | null;
  readonly autoRenewal: boolean;
  readonly discountPercent: number | null;
  readonly branchesCount: number;
  readonly revision: number;
  readonly updatedAt: string;
}

export interface SuperadminSubscriptionHistoryEntry {
  readonly id: string;
  readonly subscriptionId: string;
  readonly actorId: string;
  readonly operation: string;
  readonly previousStatus: SubscriptionLifecycleStatus | null;
  readonly nextStatus: SubscriptionLifecycleStatus;
  readonly reason: string | null;
  readonly revision: number;
  readonly occurredAt: string;
}

export interface SuperadminSubscriptionsKpiSummary {
  readonly totalSubscriptions: number;
  readonly activeCount: number;
  readonly trialCount: number;
  readonly pastDueCount: number;
  readonly gracePeriodCount: number;
  readonly suspendedCount: number;
  readonly cancelledOrExpiredCount: number;
  readonly totalMrr: number;
  readonly totalArr: number;
  readonly autoRenewalEnabledCount: number;
  readonly averageDiscountPercent: number;
}
