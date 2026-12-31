// FLOW: Feature source -> superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes.ts -> shared local type contract -> component/API/hook consumers.
/** Responsibility: Superadmin Billing Types; defines module-owned type contracts for invoices, transactions, GST configuration, and gateways. */

export type SuperadminInvoicePaymentStatus =
  | 'Paid'
  | 'Overdue'
  | 'Pending'
  | 'Partially Paid'
  | 'Failed'
  | 'Refunded';

export interface SuperadminInvoiceLineItem {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
  currency?: string;
  sacCode?: string;
}

export interface SuperadminBillingInvoiceSample {
  id: string;
  backendId?: string;
  invoiceNumber?: string;
  libraryId?: string;
  tenant: string;
  legalName?: string;
  billingAddress?: string;
  cityStatePin?: string;
  date: string;
  dueDate?: string;
  amount: number;
  currency?: string;
  subtotal?: number;
  discount?: number;
  promoCode?: string;
  cgst?: number;
  sgst?: number;
  igst?: number;
  status: SuperadminInvoicePaymentStatus;
  method: string;
  gateway?: 'Razorpay' | 'Stripe' | 'UPI' | 'Direct Transfer';
  gst: string;
  phone?: string;
  email?: string;
  contact?: string;
  planName?: string;
  billingCycle?: 'Monthly' | 'Half-Yearly' | 'Annual';
  paidAmount?: number;
  balanceDue?: number;
  retryCount?: number;
  failureReason?: string;
  webhookVerified?: boolean;
  paymentReference?: string;
  utr?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  creditNoteId?: string;
  revision?: number;
  items?: SuperadminInvoiceLineItem[];
}

export interface SuperadminPaymentTransaction {
  id: string;
  invoiceId: string;
  tenant: string;
  date: string;
  amount: number;
  currency?: string;
  fee: number;
  netAmount: number;
  method: 'UPI' | 'Card' | 'Netbanking' | 'Direct Transfer';
  gateway: 'Razorpay' | 'Stripe' | 'Cashfree' | 'Dynamic UPI QR';
  utr: string;
  status: 'Success' | 'Failed' | 'Refunded' | 'Pending';
  failureReason?: string;
}

export interface SuperadminGstTaxConfig {
  legalName: string;
  tradeName: string;
  billingAddress: string;
  state: string;
  stateCode: string;
  pinCode: string;
  gstin: string;
  sacCode: string;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  rcmApplicable: boolean;
  invoicePrefix: string;
  creditNotePrefix: string;
  nextInvoiceNumber: number;
  autoInvoiceCycle: 'Monthly' | 'Quarterly' | 'Annual';
}

export interface SuperadminGatewayConfig {
  razorpayEnabled: boolean;
  razorpayKeyId: string;
  razorpaySecret: string;
  razorpayWebhookSecret: string;
  stripeEnabled: boolean;
  stripePublishableKey: string;
  stripeSecretKey: string;
  upiEnabled: boolean;
  upiVpa: string;
  upiMerchantName: string;
  allowPartialPayments: boolean;
  partialPaymentMinPercent: number;
}

export interface SuperadminCreditNote {
  id: string;
  invoiceId: string;
  tenant: string;
  date: string;
  amount: number;
  currency?: string;
  reason: 'Cancellation' | 'Billing Error' | 'Goodwill Refund' | 'Plan Downgrade';
  status: 'Refunded' | 'Adjusted' | 'Pending';
}

export interface LibraryTenantOption {
  id?: string;
  name: string;
  legalName: string;
  gst: string;
  billingAddress: string;
  cityStatePin: string;
  email: string;
  phone: string;
  defaultTaxType: 'intra' | 'inter';
}

export interface SuperadminBillingInvoicesSummary {
  totalInvoices: number;
  paidCount: number;
  overdueCount: number;
  pendingCount: number;
  partiallyPaidCount: number;
  failedCount: number;
  refundedCount: number;
  totalBilledAmount: number;
  totalCollectedAmount: number;
  totalOutstandingAmount: number;
  overdueAmount: number;
  pendingAmount: number;
  totalTaxAmount: number;
}
