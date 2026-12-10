// RESPONSIBILITY: Superadmin module artifact for superadmin-subscriptions-overview-command-response.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import type { SuperadminSubscriptionViewRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export class SuperadminSubscriptionsOverviewCommandResponseDto {
  @ApiProperty()
  declare success: boolean;
  @ApiProperty()
  declare operation: string;
  @ApiProperty()
  declare subscription: SuperadminSubscriptionViewRecord;
  @ApiProperty()
  declare idempotencyKey: string | null;
  @ApiProperty()
  declare eventType: string;
  @ApiProperty()
  declare occurredAt: string;
}
