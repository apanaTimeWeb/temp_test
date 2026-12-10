// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-invoices-financial-ledger-entry.mapper.ts.
import { Injectable } from '@nestjs/common';
import {
  buildInvoiceLedgerEntries,
  type BillingInvoiceLedgerEntryProjection,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-financial-ledger-entry.domain.js';
import type { SuperadminBillingInvoiceRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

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
