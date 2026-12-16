// RESPONSIBILITY: Domain contracts and port interfaces for subscriptions-active-subscribers.
// FLOW: controllers -> services -> ports -> PostgreSQL repository

export type ActiveSubscriberPaymentStatus = 'Paid' | 'Due Soon' | 'Overdue';
export type ActiveSubscriberCycle = 'Monthly' | 'Yearly';

export interface SuperadminActiveSubscriberRecord {
  readonly id: string;
  readonly tenant: string;
  readonly plan: string;
  readonly cycle: ActiveSubscriberCycle;
  readonly mrr: number;
  readonly status: ActiveSubscriberPaymentStatus;
  readonly phone?: string;
  readonly email?: string;
  readonly billingContact?: string;
  readonly renewalDate?: string;
}

export interface SuperadminActiveSubscribersKpiSummary {
  readonly totalSubscribers: number;
  readonly paidCount: number;
  readonly dueSoonCount: number;
  readonly overdueCount: number;
  readonly totalMrr: number;
  readonly overdueMrr: number;
  readonly whatsappReachableCount: number;
}

export interface SuperadminActiveSubscribersActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId: string;
  readonly ipAddress?: string;
}

export interface ActiveSubscribersAuditMeta {
  readonly actorId: string;
  readonly roleId?: string;
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface ActiveSubscribersReadStoragePort {
  list(filters: {
    search?: string;
    status?: string;
    plan?: string;
    cycle?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly SuperadminActiveSubscriberRecord[];
    allSummaryItems: readonly SuperadminActiveSubscriberRecord[];
    total: number;
    page: number;
    limit: number;
  }>;
  findByIdsAsync(ids: readonly string[]): Promise<readonly SuperadminActiveSubscriberRecord[]>;
}

export interface ActiveSubscribersWhatsAppDispatchPort {
  sendBulk(payload: {
    subscriberIds: readonly string[];
    templateKey: string;
    message: string;
    requestId: string;
    auditMeta?: ActiveSubscribersAuditMeta;
  }): Promise<{
    dispatchedCount: number;
    skippedCount: number;
    batchId: string;
  }>;
}
