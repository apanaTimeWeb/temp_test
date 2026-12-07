import { z } from 'zod';

export const SuperadminBillingInvoicesCreditNoteIssueSchema = z
  .object({
    invoiceId: z.string().trim().min(1),
    creditAmount: z.coerce.number().positive(),
    reason: z.string().trim().min(3).max(500),
  })
  .strict();

export class SuperadminBillingInvoicesCreditNoteIssueRequestDto {
  declare invoiceId: string;
  declare creditAmount: number;
  declare reason: string;
}
