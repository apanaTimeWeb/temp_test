// RESPONSIBILITY: Pure mapping for billing-invoices (financial ledger entry); no I/O, no framework state (Rule 89).
// FLOW: SuperadminBillingInvoicesResponseMapper -> SuperadminBillingInvoicesFinancialLedgerEntryMapper -> mapped output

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
