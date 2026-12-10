// RESPONSIBILITY: Request/response contract for subscriptions-overview (subscription history request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminSubscriptionsOverviewSubscriptionHistoryService -> SuperadminSubscriptionsOverviewSubscriptionHistoryRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

export const SuperadminSubscriptionsOverviewHistoryRequestSchema = z.object({
  subscriptionId: z.string().trim().min(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export type SuperadminSubscriptionsOverviewHistoryRequestInput = z.infer<
  typeof SuperadminSubscriptionsOverviewHistoryRequestSchema
>;

export class SuperadminSubscriptionsOverviewSubscriptionHistoryRequestDto {
  @ApiProperty()
  declare subscriptionId: string;
  limit = 25;
}
