// RESPONSIBILITY: Request/response contract for subscriptions-active-subscribers (active subscribers response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService | SuperadminSubscriptionsActiveSubscribersRagMapper | SuperadminSubscriptionsActiveSubscribersResponseMapper -> SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type {
  SuperadminActiveSubscriberRecord,
  SuperadminActiveSubscribersKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

export class SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto {
  @ApiProperty()
  declare items: readonly SuperadminActiveSubscriberRecord[];
  @ApiProperty()
  declare total: number;
  @ApiProperty()
  declare page: number;
  @ApiProperty()
  declare limit: number;
  @ApiProperty()
  declare summary: SuperadminActiveSubscribersKpiSummary;
  @ApiProperty()
  declare generatedAt: string;
}
