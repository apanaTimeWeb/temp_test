// RESPONSIBILITY: Request contract for subscriptions-overview bulk WhatsApp metadata dispatch (strict Zod + class-validator, WET).
// FLOW: CommandController -> BulkWhatsappDispatchService -> SuperadminOverviewBulkWhatsappDispatchSchema / DTO

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { z } from 'zod';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';

export const SuperadminOverviewBulkWhatsappDispatchSchema = z
  .object({
    subscriberIds: z
      .array(z.string().trim().uuid())
      .min(1)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BULK_RECIPIENTS),
    templateKey: z
      .string()
      .trim()
      .min(1)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_TEMPLATE_KEY_LENGTH),
    message: z
      .string()
      .trim()
      .min(1)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_MESSAGE_LENGTH),
    includeOverdueOnly: z.boolean().default(false),
  })
  .strict();

export type SuperadminOverviewBulkWhatsappDispatchInput = z.infer<
  typeof SuperadminOverviewBulkWhatsappDispatchSchema
>;

export class SuperadminSubscriptionsOverviewBulkWhatsappDispatchRequestDto {
  @ApiProperty({
    type: [String],
    format: 'uuid',
    minItems: 1,
    maxItems: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BULK_RECIPIENTS,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BULK_RECIPIENTS)
  @IsUUID('all', { each: true })
  declare subscriberIds: string[];

  @ApiProperty({ maxLength: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_TEMPLATE_KEY_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_TEMPLATE_KEY_LENGTH)
  declare templateKey: string;

  @ApiProperty({ maxLength: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_MESSAGE_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_MESSAGE_LENGTH)
  declare message: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  includeOverdueOnly = false;
}
