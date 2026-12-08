import type { SuperadminSubscriptionViewRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export class SuperadminSubscriptionsOverviewCommandResponseDto {
  declare success: boolean;
  declare operation: string;
  declare subscription: SuperadminSubscriptionViewRecord;
  declare idempotencyKey: string | null;
  declare eventType: string;
  declare occurredAt: string;
}
