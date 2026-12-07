import type { SuperadminSubscriptionsKpiSummary } from '../overview-types/superadmin-subscriptions-overview-types.ts';

export class SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto {
  declare summary: SuperadminSubscriptionsKpiSummary;
  declare generatedAt: string;
}
