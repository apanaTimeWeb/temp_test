import type { SuperadminBillingInvoiceRecord } from '../invoices-types/superadmin-billing-invoices-types.ts';

export class SuperadminBillingInvoicesCommandResponseDto {
  declare success: boolean;
  declare operation: string;
  declare invoice: SuperadminBillingInvoiceRecord;
  declare idempotencyKey: string | null;
  declare eventType: string;
  declare occurredAt: string;
}
