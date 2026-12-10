// RESPONSIBILITY: Request/response contract for subscriptions-overview (subscription summary response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminSubscriptionsOverviewResponseMapper | SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService -> SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { SuperadminSubscriptionsKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export class SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto {
  @ApiProperty()
  declare summary: SuperadminSubscriptionsKpiSummary;
  @ApiProperty()
  declare generatedAt: string;
}
