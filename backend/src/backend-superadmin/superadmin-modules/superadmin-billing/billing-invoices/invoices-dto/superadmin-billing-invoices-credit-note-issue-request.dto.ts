// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-invoices-credit-note-issue-request.dto.ts.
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
