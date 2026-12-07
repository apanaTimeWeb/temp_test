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
  declare maxRetries: number;
  declare retryIntervalHours: number;
  declare graceDaysBeforeSuspension: number;
  declare autoSuspendOnFinalFailure: boolean;
  declare notifyWhatsappOnFailure: boolean;
  declare notifyEmailOnFailure: boolean;
}
