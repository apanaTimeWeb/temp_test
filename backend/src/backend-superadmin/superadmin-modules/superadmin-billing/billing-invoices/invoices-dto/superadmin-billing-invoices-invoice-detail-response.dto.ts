// RESPONSIBILITY: Request/response contract for billing-invoices (invoice detail response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminBillingInvoicesInvoiceDetailQueryService | SuperadminBillingInvoicesResponseMapper -> SuperadminBillingInvoicesInvoiceDetailResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { BillingInvoiceLedgerEntryProjection } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-financial-ledger-entry.domain.js';
import type { SuperadminBillingInvoiceRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export class SuperadminBillingInvoicesInvoiceDetailResponseDto {
  @ApiProperty()
  declare invoice: SuperadminBillingInvoiceRecord;
  @ApiProperty()
  declare ledgerEntries: readonly BillingInvoiceLedgerEntryProjection[];
  @ApiProperty()
  declare generatedAt: string;
}
