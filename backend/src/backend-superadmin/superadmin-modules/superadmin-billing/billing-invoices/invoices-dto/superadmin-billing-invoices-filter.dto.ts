// RESPONSIBILITY: Request/response contract for billing-invoices (filter); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminBillingInvoicesInvoiceListQueryService -> SuperadminBillingInvoicesFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import {
  SUPERADMIN_BILLING_CYCLES,
  SUPERADMIN_BILLING_INVOICES_LIMITS,
  SUPERADMIN_BILLING_INVOICE_STATUSES,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';

export const SuperadminBillingInvoicesFilterSchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum([...SUPERADMIN_BILLING_INVOICE_STATUSES, 'ALL']).optional(),
  billingCycle: z.enum([...SUPERADMIN_BILLING_CYCLES, 'ALL']).optional(),
  method: z.string().trim().max(60).optional(),
  gateway: z.enum(['Razorpay', 'Stripe', 'UPI', 'Direct Transfer', 'ALL']).optional(),
  page: z.coerce.number().int().min(1).default(SUPERADMIN_BILLING_INVOICES_LIMITS.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_BILLING_INVOICES_LIMITS.MAX_LIMIT)
    .default(SUPERADMIN_BILLING_INVOICES_LIMITS.DEFAULT_LIMIT),
  format: z.enum(['json', 'rag']).optional(),
});

export type SuperadminBillingInvoicesFilterInput = z.infer<
  typeof SuperadminBillingInvoicesFilterSchema
>;

export class SuperadminBillingInvoicesFilterDto {
  @ApiPropertyOptional()
  search?: string;
  @ApiPropertyOptional()
  status?: (typeof SUPERADMIN_BILLING_INVOICE_STATUSES)[number] | 'ALL';
  @ApiPropertyOptional()
  billingCycle?: (typeof SUPERADMIN_BILLING_CYCLES)[number] | 'ALL';
  @ApiPropertyOptional()
  method?: string;
  @ApiPropertyOptional()
  gateway?: 'Razorpay' | 'Stripe' | 'UPI' | 'Direct Transfer' | 'ALL';
  page = SUPERADMIN_BILLING_INVOICES_LIMITS.DEFAULT_PAGE;
  limit = SUPERADMIN_BILLING_INVOICES_LIMITS.DEFAULT_LIMIT;
  @ApiPropertyOptional()
  format?: 'json' | 'rag';
}
