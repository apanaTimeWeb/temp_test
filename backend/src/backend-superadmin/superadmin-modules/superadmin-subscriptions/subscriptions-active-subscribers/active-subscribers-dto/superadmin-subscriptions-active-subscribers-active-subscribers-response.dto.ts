import type {
  SuperadminActiveSubscriberRecord,
  SuperadminActiveSubscribersKpiSummary,
} from '../active-subscribers-types/superadmin-subscriptions-active-subscribers-types.ts';

export class SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto {
  declare items: readonly SuperadminActiveSubscriberRecord[];
  declare total: number;
  declare page: number;
  declare limit: number;
  declare summary: SuperadminActiveSubscribersKpiSummary;
  declare generatedAt: string;
}
