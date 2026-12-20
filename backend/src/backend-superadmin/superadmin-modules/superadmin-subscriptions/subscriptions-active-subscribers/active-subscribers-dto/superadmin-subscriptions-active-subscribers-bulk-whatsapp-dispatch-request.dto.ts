// RESPONSIBILITY: Request/response contract for subscriptions-active-subscribers (bulk whatsapp dispatch request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: CommandController -> BulkWhatsappDispatchService -> SuperadminActiveSubscribersBulkWhatsappDispatchSchema / DTO

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { z } from 'zod';

import { SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';

export const SuperadminActiveSubscribersBulkWhatsappDispatchSchema = z
  .object({
    subscriberIds: z
      .array(z.string().trim().min(1).max(120))
      .min(1)
      .max(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_BULK_RECIPIENTS),
    templateKey: z
      .string()
      .trim()
      .min(1)
      .max(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_TEMPLATE_KEY_LENGTH),
    message: z
      .string()
      .trim()
      .min(1)
      .max(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_MESSAGE_LENGTH),
    includeOverdueOnly: z.boolean().default(false),
  })
  .strict();

export type SuperadminActiveSubscribersBulkWhatsappDispatchInput = z.infer<
  typeof SuperadminActiveSubscribersBulkWhatsappDispatchSchema
>;

export class SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchRequestDto {
  @ApiProperty({
    type: [String],
    minItems: 1,
    maxItems: SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_BULK_RECIPIENTS,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_BULK_RECIPIENTS)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(120, { each: true })
  declare subscriberIds: string[];

  @ApiProperty({ maxLength: SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_TEMPLATE_KEY_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_TEMPLATE_KEY_LENGTH)
  declare templateKey: string;

  @ApiProperty({ maxLength: SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_MESSAGE_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_MESSAGE_LENGTH)
  declare message: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  includeOverdueOnly = false;
}
