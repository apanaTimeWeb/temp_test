import type { SuperadminSubscriptionViewRecord } from '../overview-types/superadmin-subscriptions-overview-types.ts';

export class SuperadminSubscriptionsOverviewCommandResponseDto {
  declare success: boolean;
  declare operation: string;
  declare subscription: SuperadminSubscriptionViewRecord;
  declare idempotencyKey: string | null;
  declare eventType: string;
  declare occurredAt: string;
}
