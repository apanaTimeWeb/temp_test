// RESPONSIBILITY: Request/response contract for billing-invoices (credit note issue request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminBillingInvoicesCreditNoteIssueService -> SuperadminBillingInvoicesCreditNoteIssueRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

export const SuperadminBillingInvoicesCreditNoteIssueSchema = z
  .object({
    invoiceId: z.string().trim().min(1),
    creditAmount: z.coerce.number().positive(),
    reason: z.string().trim().min(3).max(500),
  })
  .strict();

export class SuperadminBillingInvoicesCreditNoteIssueRequestDto {
  @ApiProperty()
  declare invoiceId: string;
  @ApiProperty()
  declare creditAmount: number;
  @ApiProperty()
  declare reason: string;
}
