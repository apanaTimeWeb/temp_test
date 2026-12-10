// RESPONSIBILITY: Request/response contract for billing-invoices (payment failure policy update request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminBillingInvoicesPaymentFailurePolicyUpdateService -> SuperadminBillingInvoicesPaymentFailurePolicyUpdateRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

export const SuperadminBillingInvoicesPaymentFailurePolicyUpdateSchema = z
  .object({
    maxRetries: z.coerce.number().int().min(1).max(10),
    retryIntervalHours: z.coerce.number().int().min(1).max(168),
    graceDaysBeforeSuspension: z.coerce.number().int().min(0).max(60),
    autoSuspendOnFinalFailure: z.boolean(),
    notifyWhatsappOnFailure: z.boolean(),
    notifyEmailOnFailure: z.boolean(),
  })
  .strict();

export class SuperadminBillingInvoicesPaymentFailurePolicyUpdateRequestDto {
  @ApiProperty()
  declare maxRetries: number;
  @ApiProperty()
  declare retryIntervalHours: number;
  @ApiProperty()
  declare graceDaysBeforeSuspension: number;
  @ApiProperty()
  declare autoSuspendOnFinalFailure: boolean;
  @ApiProperty()
  declare notifyWhatsappOnFailure: boolean;
  @ApiProperty()
  declare notifyEmailOnFailure: boolean;
}
