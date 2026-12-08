import type { BillingInvoiceLedgerEntryProjection } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-financial-ledger-entry.domain.js';
import type { SuperadminBillingInvoiceRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export class SuperadminBillingInvoicesInvoiceDetailResponseDto {
  declare invoice: SuperadminBillingInvoiceRecord;
  declare ledgerEntries: readonly BillingInvoiceLedgerEntryProjection[];
  declare generatedAt: string;
}
