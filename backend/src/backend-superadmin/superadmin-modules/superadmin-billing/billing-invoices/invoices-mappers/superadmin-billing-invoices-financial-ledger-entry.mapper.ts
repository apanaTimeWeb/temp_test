import { Injectable } from '@nestjs/common';
import {
  buildInvoiceLedgerEntries,
  type BillingInvoiceLedgerEntryProjection,
} from '../invoices-domain/superadmin-billing-invoices-financial-ledger-entry.domain.ts';
import type { SuperadminBillingInvoiceRecord } from '../invoices-types/superadmin-billing-invoices-types.ts';

@Injectable()
export class SuperadminBillingInvoicesFinancialLedgerEntryMapper {
  toLedgerEntries(
    invoice: SuperadminBillingInvoiceRecord,
  ): readonly BillingInvoiceLedgerEntryProjection[] {
    return buildInvoiceLedgerEntries({
      invoiceId: invoice.id,
      amount: invoice.amount,
      postedAt: invoice.updatedAt,
    });
  }
}
