// RESPONSIBILITY: Route prefix, permission codes, limits and event names for billing-invoices.
// FLOW: SuperadminBillingInvoicesCreditNoteIssueService | SuperadminBillingInvoicesInvoiceCreateService | SuperadminBillingInvoicesInvoiceUpdateService | SuperadminBillingInvoicesPaymentFailurePolicyUpdateService -> superadmin-billing-invoices-events.constants.ts

export const SUPERADMIN_BILLING_INVOICES_EVENTS = {
  INVOICE_CREATED: 'BILLING.INVOICE.CREATED',
  INVOICE_UPDATED: 'BILLING.INVOICE.UPDATED',
  INVOICE_MARKED_PAID: 'BILLING.INVOICE.MARKED_PAID',
  INVOICE_AUTO_GENERATED: 'BILLING.INVOICE.AUTO_GENERATED',
  CREDIT_NOTE_ISSUED: 'BILLING.CREDIT_NOTE.ISSUED',
  PAYMENT_FAILURE_POLICY_UPDATED: 'BILLING.FAILURE_POLICY.UPDATED',
} as const;

export type SuperadminBillingInvoicesEventName =
  (typeof SUPERADMIN_BILLING_INVOICES_EVENTS)[keyof typeof SUPERADMIN_BILLING_INVOICES_EVENTS];
