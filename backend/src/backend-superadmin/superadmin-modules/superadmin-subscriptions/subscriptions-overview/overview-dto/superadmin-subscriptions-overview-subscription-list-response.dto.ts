import type {
  SuperadminSubscriptionViewRecord,
  SuperadminSubscriptionsKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export class SuperadminSubscriptionsOverviewSubscriptionListResponseDto {
  declare items: readonly SuperadminSubscriptionViewRecord[];
  declare total: number;
  declare page: number;
  declare limit: number;
  declare summary: SuperadminSubscriptionsKpiSummary;
  declare generatedAt: string;
}
