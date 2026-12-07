import type { BillingInvoiceLedgerEntryProjection } from '../invoices-domain/superadmin-billing-invoices-financial-ledger-entry.domain.ts';
import type { SuperadminBillingInvoiceRecord } from '../invoices-types/superadmin-billing-invoices-types.ts';

export class SuperadminBillingInvoicesInvoiceDetailResponseDto {
  declare invoice: SuperadminBillingInvoiceRecord;
  declare ledgerEntries: readonly BillingInvoiceLedgerEntryProjection[];
  declare generatedAt: string;
}
