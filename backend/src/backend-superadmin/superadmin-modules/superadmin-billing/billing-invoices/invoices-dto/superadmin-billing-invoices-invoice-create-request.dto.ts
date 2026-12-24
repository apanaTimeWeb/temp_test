// RESPONSIBILITY: Request/response contract for billing-invoices (invoice create request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminBillingInvoicesInvoiceCreateService -> SuperadminBillingInvoicesInvoiceCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import {
  SUPERADMIN_BILLING_CYCLES,
  SUPERADMIN_BILLING_INVOICES_LIMITS,
  SUPERADMIN_BILLING_INVOICE_STATUSES,
  SUPERADMIN_BILLING_TAX_TYPES,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';

export const SuperadminBillingInvoicesCreateRequestSchema = z
  .object({
    invoiceId: z
      .string()
      .trim()
      .regex(/^INV-\d{4,6}-(?:\d{4,6}|[A-Z0-9]{6,10})$/, 'Invoice format must be INV-YYYY-XXXX'),
    tenant: z.string().trim().min(2).max(SUPERADMIN_BILLING_INVOICES_LIMITS.MAX_TENANT_LENGTH),
    legalName: z.string().trim().max(SUPERADMIN_BILLING_INVOICES_LIMITS.MAX_LEGAL_NAME_LENGTH).optional(),
    billingAddress: z
      .string()
      .trim()
      .max(SUPERADMIN_BILLING_INVOICES_LIMITS.MAX_ADDRESS_LENGTH)
      .optional(),
    cityStatePin: z.string().trim().max(100).optional(),
    gst: z.string().trim().length(SUPERADMIN_BILLING_INVOICES_LIMITS.GSTIN_LENGTH).optional(),
    subtotal: z.coerce.number().positive(),
    discount: z.coerce.number().nonnegative().default(0),
    taxType: z.enum(SUPERADMIN_BILLING_TAX_TYPES),
    method: z.string().trim().min(1),
    status: z.enum(SUPERADMIN_BILLING_INVOICE_STATUSES),
    billingCycle: z.enum(SUPERADMIN_BILLING_CYCLES),
    email: z.string().trim().email().max(254).optional(),
    phone: z.string().trim().max(30).optional(),
    libraryId: z.string().uuid().optional(),
    promoCode: z.string().trim().toUpperCase().min(2).max(40).optional(),
    gateway: z.enum(['Razorpay', 'Stripe', 'UPI', 'Direct Transfer']).optional(),
  })
  .strict();

export type SuperadminBillingInvoicesCreateRequestInput = z.infer<
  typeof SuperadminBillingInvoicesCreateRequestSchema
>;

export class SuperadminBillingInvoicesInvoiceCreateRequestDto {
  @ApiProperty()
  declare invoiceId: string;
  @ApiProperty()
  declare tenant: string;
  @ApiPropertyOptional()
  legalName?: string;
  @ApiPropertyOptional()
  billingAddress?: string;
  @ApiPropertyOptional()
  cityStatePin?: string;
  @ApiPropertyOptional()
  gst?: string;
  @ApiProperty()
  declare subtotal: number;
  discount = 0;
  @ApiProperty()
  declare taxType: 'intra' | 'inter';
  @ApiProperty()
  declare method: string;
  @ApiProperty()
  declare status: (typeof SUPERADMIN_BILLING_INVOICE_STATUSES)[number];
  @ApiProperty()
  declare billingCycle: (typeof SUPERADMIN_BILLING_CYCLES)[number];
  @ApiPropertyOptional()
  email?: string;
  @ApiPropertyOptional()
  phone?: string;
  @ApiPropertyOptional()
  libraryId?: string;
  @ApiPropertyOptional({ maxLength: 40 })
  promoCode?: string;
  @ApiPropertyOptional()
  gateway?: 'Razorpay' | 'Stripe' | 'UPI' | 'Direct Transfer';
}
