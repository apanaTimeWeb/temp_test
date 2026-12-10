// RESPONSIBILITY: Type definitions for subscriptions-active-subscribers.
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService | SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto | SuperadminSubscriptionsActiveSubscribersAuthorizationService | SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService | +7 more -> superadmin-subscriptions-active-subscribers-types.ts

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
}
