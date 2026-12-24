// RESPONSIBILITY: Request/response contract for billing-invoices (invoice update request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminBillingInvoicesInvoiceUpdateService -> SuperadminBillingInvoicesInvoiceUpdateRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_BILLING_INVOICE_STATUSES } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';

export const SuperadminBillingInvoicesUpdateRequestSchema = z
  .object({
    status: z.enum(SUPERADMIN_BILLING_INVOICE_STATUSES).optional(),
    paidAmount: z.coerce.number().min(0).optional(),
    method: z.string().trim().min(1).optional(),
    gateway: z.enum(['Razorpay', 'Stripe', 'UPI', 'Direct Transfer']).optional(),
    failureReason: z.string().trim().max(500).optional(),
    webhookVerified: z.boolean().optional(),
    offlinePaymentConfirmed: z.boolean().optional(),
    paymentReference: z.string().trim().max(120).optional(),
    expectedRevision: z.coerce.number().int().min(0).optional(),
  })
  .strict();

export class SuperadminBillingInvoicesInvoiceUpdateRequestDto {
  @ApiPropertyOptional()
  status?: (typeof SUPERADMIN_BILLING_INVOICE_STATUSES)[number];
  @ApiPropertyOptional()
  paidAmount?: number;
  @ApiPropertyOptional()
  method?: string;
  @ApiPropertyOptional()
  gateway?: 'Razorpay' | 'Stripe' | 'UPI' | 'Direct Transfer';
  @ApiPropertyOptional()
  failureReason?: string;
  @ApiPropertyOptional()
  webhookVerified?: boolean;
  @ApiPropertyOptional()
  offlinePaymentConfirmed?: boolean;
  @ApiPropertyOptional()
  paymentReference?: string;
  @ApiPropertyOptional()
  expectedRevision?: number;
}
