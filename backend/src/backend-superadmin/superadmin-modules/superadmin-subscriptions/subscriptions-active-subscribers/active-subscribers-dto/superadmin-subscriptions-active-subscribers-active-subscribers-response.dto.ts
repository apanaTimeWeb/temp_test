import type {
  SuperadminActiveSubscriberRecord,
  SuperadminActiveSubscribersKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

export class SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto {
  declare items: readonly SuperadminActiveSubscriberRecord[];
  declare total: number;
  declare page: number;
  declare limit: number;
  declare summary: SuperadminActiveSubscribersKpiSummary;
  declare generatedAt: string;
}
