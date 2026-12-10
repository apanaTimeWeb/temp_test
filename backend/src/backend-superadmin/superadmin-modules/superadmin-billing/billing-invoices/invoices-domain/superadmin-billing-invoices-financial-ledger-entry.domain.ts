// RESPONSIBILITY: Framework-free domain rules/models for billing-invoices (financial ledger entry).
// FLOW: SuperadminBillingInvoicesFinancialLedgerEntryMapper | SuperadminBillingInvoicesInvoiceDetailResponseDto -> superadmin-billing-invoices-financial-ledger-entry.domain.ts

export interface BillingInvoiceLedgerEntryProjection {
  readonly entryId: string;
  readonly invoiceId: string;
  readonly accountCode: string;
  readonly direction: 'DEBIT' | 'CREDIT';
  readonly amountMinor: string;
  readonly currency: string;
  readonly postedAt: string;
}

export function buildInvoiceLedgerEntries(input: {
  invoiceId: string;
  amount: number;
  postedAt: string;
}): readonly BillingInvoiceLedgerEntryProjection[] {
  const minor = String(Math.round(input.amount * 100));
  return Object.freeze([
    {
      entryId: `${input.invoiceId}:ar-debit`,
      invoiceId: input.invoiceId,
      accountCode: '1100_ACCOUNTS_RECEIVABLE',
      direction: 'DEBIT',
      amountMinor: minor,
      currency: 'INR',
      postedAt: input.postedAt,
    },
    {
      entryId: `${input.invoiceId}:rev-credit`,
      invoiceId: input.invoiceId,
      accountCode: '4000_SUBSCRIPTION_REVENUE',
      direction: 'CREDIT',
      amountMinor: minor,
      currency: 'INR',
      postedAt: input.postedAt,
    },
  ]);
}
