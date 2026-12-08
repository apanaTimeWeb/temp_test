import type { SuperadminBillingInvoiceRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export class SuperadminBillingInvoicesCommandResponseDto {
  declare success: boolean;
  declare operation: string;
  declare invoice: SuperadminBillingInvoiceRecord;
  declare idempotencyKey: string | null;
  declare eventType: string;
  declare occurredAt: string;
}
