import type {
  SuperadminSubscriptionViewRecord,
  SuperadminSubscriptionsKpiSummary,
} from '../overview-types/superadmin-subscriptions-overview-types.ts';

export class SuperadminSubscriptionsOverviewSubscriptionListResponseDto {
  declare items: readonly SuperadminSubscriptionViewRecord[];
  declare total: number;
  declare page: number;
  declare limit: number;
  declare summary: SuperadminSubscriptionsKpiSummary;
  declare generatedAt: string;
}
