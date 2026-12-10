// RESPONSIBILITY: Superadmin module artifact for superadmin-subscriptions-overview-subscription-list-response.dto.ts.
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
