// RESPONSIBILITY: Request contract for idempotent auto-invoice generation from active SaaS subscriptions (strict Zod).
// FLOW: CommandController -> AutoGenerateService -> SuperadminBillingInvoicesAutoGenerateSchema / DTO

import { ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export const SuperadminBillingInvoicesAutoGenerateSchema = z
  .object({
    billingMonth: z
      .string()
      .trim()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'billingMonth must be YYYY-MM')
      .optional(),
    dryRun: z.boolean().optional().default(false),
  })
  .strict();

export type SuperadminBillingInvoicesAutoGenerateInput = z.infer<
  typeof SuperadminBillingInvoicesAutoGenerateSchema
>;

export class SuperadminBillingInvoicesAutoGenerateRequestDto {
  @ApiPropertyOptional({ example: '2026-12' })
  billingMonth?: string;
  @ApiPropertyOptional({ default: false })
  dryRun = false;
}
