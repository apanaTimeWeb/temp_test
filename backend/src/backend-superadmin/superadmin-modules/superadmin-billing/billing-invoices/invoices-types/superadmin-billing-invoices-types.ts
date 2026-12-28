// RESPONSIBILITY: Type definitions for billing-invoices.
// FLOW: SuperadminBillingInvoicesAuthorizationService | SuperadminBillingInvoicesCommandController | SuperadminBillingInvoicesCommandResponseDto | SuperadminBillingInvoicesCreditNoteIssueService | +14 more -> superadmin-billing-invoices-types.ts

export type SuperadminInvoicePaymentStatus =
  | 'Paid'
  | 'Overdue'
  | 'Pending'
  | 'Partially Paid'
  | 'Failed'
  | 'Refunded';

export type SuperadminInvoiceGateway =
  | 'Razorpay'
  | 'Stripe'
  | 'UPI'
  | 'Direct Transfer';

export interface SuperadminInvoiceLineItem {
  readonly description: string;
  readonly quantity: number;
  readonly rate: number;
  readonly amount: number;
  readonly sacCode?: string;
}

export interface SuperadminBillingInvoiceRecord {
  readonly id: string;
  readonly invoiceNumber: string;
  readonly libraryId: string;
  readonly tenant: string;
  readonly legalName?: string;
  readonly billingAddress?: string;
  readonly cityStatePin?: string;
  readonly date: string;
  readonly dueDate?: string;
  readonly amount: number;
  readonly subtotal: number;
  readonly discount: number;
  readonly promoCode?: string;
  readonly cgst: number;
  readonly sgst: number;
  readonly igst: number;
  readonly taxType: 'intra' | 'inter';
  readonly status: SuperadminInvoicePaymentStatus;
  readonly method: string;
  readonly gateway?: SuperadminInvoiceGateway;
  readonly gst: string;
  readonly phone?: string;
  readonly email?: string;
  readonly contact?: string;
  readonly planName?: string;
  readonly billingCycle: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annual';
  readonly paidAmount: number;
  readonly balanceDue: number;
  readonly retryCount: number;
  readonly failureReason?: string;
  readonly webhookVerified: boolean;
  readonly paymentReference?: string;
  readonly utr?: string;
  readonly verifiedAt?: string;
  readonly verifiedBy?: string;
  readonly creditNoteId?: string;
  readonly items: readonly SuperadminInvoiceLineItem[];
  readonly revision: number;
  readonly updatedAt: string;
}

export interface SuperadminBillingInvoicesKpiSummary {
  readonly totalInvoices: number;
  readonly paidCount: number;
  readonly overdueCount: number;
  readonly pendingCount: number;
  readonly partiallyPaidCount: number;
  readonly failedCount: number;
  readonly refundedCount: number;
  readonly totalBilledAmount: number;
  readonly totalCollectedAmount: number;
  readonly totalOutstandingAmount: number;
  readonly overdueAmount: number;
  readonly pendingAmount: number;
  readonly totalTaxAmount: number;
}

export interface SuperadminPaymentFailurePolicy {
  readonly maxRetries: number;
  readonly retryIntervalHours: number;
  readonly graceDaysBeforeSuspension: number;
  readonly autoSuspendOnFinalFailure: boolean;
  readonly notifyWhatsappOnFailure: boolean;
  readonly notifyEmailOnFailure: boolean;
  readonly updatedAt: string;
}

export interface SuperadminBillingActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId: string;
}
