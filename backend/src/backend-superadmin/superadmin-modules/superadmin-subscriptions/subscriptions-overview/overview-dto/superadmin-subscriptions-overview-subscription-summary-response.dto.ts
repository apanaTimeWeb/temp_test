import type { SuperadminSubscriptionsKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export class SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto {
  declare summary: SuperadminSubscriptionsKpiSummary;
  declare generatedAt: string;
}
