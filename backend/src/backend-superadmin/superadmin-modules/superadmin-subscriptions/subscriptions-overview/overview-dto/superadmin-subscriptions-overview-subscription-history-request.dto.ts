// RESPONSIBILITY: Request/response contract for subscriptions-overview (subscription history request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: QueryController -> HistoryService -> SuperadminSubscriptionsOverviewHistoryRequestSchema / DTO

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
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
  @IsString()
  @MinLength(1)
  declare subscriptionId: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 25;
}
