// RESPONSIBILITY: Type definitions and repository/core port contracts for subscriptions-overview.
// FLOW: controllers -> services -> ports -> PostgreSQL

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

export type SubscriptionBillingCycle = 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY';
export type SubscriptionDisplayCycle = 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';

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
  readonly email?: string | null;
  readonly phone?: string | null;
  readonly billingContact?: string | null;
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
  readonly autoRenewalEnabledCount?: number;
  readonly averageDiscountPercent?: number;
}

export interface CoreIdempotencyPort {
  execute<T>(key: string, scope: string, work: () => Promise<T>): Promise<T>;
}

export interface CoreAuditPort {
  record(entry: {
    actor: SuperadminActorContext;
    operation: string;
    resourceId: string;
    payload: Record<string, unknown>;
  }): Promise<void>;
}

export interface CoreOutboxPort {
  publish(eventType: string, aggregateId: string, payload: Record<string, unknown>): Promise<void>;
}

export interface OverviewMutationCommitParams {
  readonly actor: SuperadminActorContext;
  readonly record: SuperadminSubscriptionViewRecord;
  readonly history: SuperadminSubscriptionHistoryEntry;
  readonly operation: string;
  readonly eventType: string;
  readonly auditPayload: Record<string, unknown>;
  readonly expectedRevision?: number;
  readonly couponCode?: string;
  readonly idempotencyKey?: string;
  readonly basePriceMajor?: number;
}

export interface SuperadminSubscriptionPromotionQuote {
  readonly promotionId: string;
  readonly code: string;
  readonly description: string | null;
  readonly discountKind: 'FIXED' | 'PERCENT';
  readonly discountAmountMinor: string | null;
  readonly discountPercent: number | null;
  readonly computedDiscountRupees: number;
  readonly effectiveDiscountPercent: number;
  readonly finalAmountRupees: number;
  readonly currency: string;
  readonly expiresAt: string | null;
}

export interface OverviewQueryStoragePort {
  save(record: SuperadminSubscriptionViewRecord): Promise<void>;
  appendHistory(entry: SuperadminSubscriptionHistoryEntry): Promise<void>;
  commitMutationWithHistoryAsync?(params: OverviewMutationCommitParams): Promise<void>;
  allAsync(): Promise<readonly SuperadminSubscriptionViewRecord[]>;
  list(filters: {
    search?: string;
    status?: string;
    cycle?: string;
    plan?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly SuperadminSubscriptionViewRecord[];
    allSummaryItems?: readonly SuperadminSubscriptionViewRecord[];
    total: number;
    page: number;
    limit: number;
  }>;
  findById(id: string): Promise<SuperadminSubscriptionViewRecord | null>;
  listHistory(subscriptionId: string, limit: number): Promise<readonly SuperadminSubscriptionHistoryEntry[]>;
  listPlansCatalogAsync?(): Promise<readonly Record<string, unknown>[]>;
  listLibrariesCatalogAsync?(): Promise<readonly Record<string, unknown>[]>;
  validatePromotionAsync?(code: string, basePriceMajor?: number, planId?: string, expectedCurrency?: string): Promise<SuperadminSubscriptionPromotionQuote>;
  checkPlanDowngradeQuotasAsync?(params: { libraryId: string; planId?: string; planName: string }): Promise<void>;
}

export interface OverviewWhatsappDispatchStoragePort {
  findByIdsAsync(ids: readonly string[]): Promise<readonly SuperadminSubscriptionViewRecord[]>;
  recordWhatsappBatchAsync(payload: {
    subscriberIds: readonly string[];
    templateKey: string;
    message: string;
    includeOverdueOnly: boolean;
    actor: SuperadminActorContext;
  }): Promise<{ readonly batchId: string; readonly dispatchedCount: number }>;
}
