// RESPONSIBILITY: Superadmin module artifact for superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';
import { SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';

export const SuperadminActiveSubscribersBulkWhatsappDispatchSchema = z
  .object({
    subscriberIds: z
      .array(z.string().trim().min(1))
      .min(1)
      .max(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_BULK_RECIPIENTS),
    templateKey: z.string().trim().min(1).max(80),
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
  @ApiProperty()
  declare subscriberIds: string[];
  @ApiProperty()
  declare templateKey: string;
  @ApiProperty()
  declare message: string;
  includeOverdueOnly = false;
}
