// RESPONSIBILITY: Request/response contract for subscriptions-overview (subscription list response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminSubscriptionsOverviewRagMapper | SuperadminSubscriptionsOverviewResponseMapper | SuperadminSubscriptionsOverviewSubscriptionListQueryService -> SuperadminSubscriptionsOverviewSubscriptionListResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type {
  SuperadminSubscriptionViewRecord,
  SuperadminSubscriptionsKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export class SuperadminSubscriptionsOverviewSubscriptionListResponseDto {
  @ApiProperty()
  declare items: readonly SuperadminSubscriptionViewRecord[];
  @ApiProperty()
  declare total: number;
  @ApiProperty()
  declare page: number;
  @ApiProperty()
  declare limit: number;
  @ApiProperty()
  declare summary: SuperadminSubscriptionsKpiSummary;
  @ApiProperty()
  declare generatedAt: string;
}
