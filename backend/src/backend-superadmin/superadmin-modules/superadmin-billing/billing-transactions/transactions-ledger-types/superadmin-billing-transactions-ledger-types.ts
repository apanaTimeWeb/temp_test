// RESPONSIBILITY: Type definitions for billing-transactions-ledger.
// FLOW: SuperadminBillingTransactionsLedgerProjectionResponseDto | SuperadminBillingTransactionsLedgerReadRepository | SuperadminBillingTransactionsLedgerResponseMapper | core-contracts.stub.ts | +1 more -> superadmin-billing-transactions-ledger-types.ts

export type PaymentTransactionMethod = 'UPI' | 'Card' | 'Netbanking' | 'Direct Transfer';
export type PaymentTransactionGateway = 'Razorpay' | 'Stripe' | 'Cashfree' | 'Dynamic UPI QR';
export type PaymentTransactionStatus = 'Success' | 'Failed' | 'Refunded' | 'Pending';

export interface TransactionsLedgerQueryFilter {
  readonly status?: PaymentTransactionStatus;
  readonly gateway?: PaymentTransactionGateway;
  readonly method?: PaymentTransactionMethod;
}

export interface SuperadminPaymentTransactionRecord {
  readonly id: string;
  readonly invoiceId: string;
  readonly tenant: string;
  readonly date: string;
  readonly amount: number;
  readonly fee: number;
  readonly netAmount: number;
  readonly method: PaymentTransactionMethod;
  readonly gateway: PaymentTransactionGateway;
  readonly utr: string;
  readonly status: PaymentTransactionStatus;
  readonly failureReason?: string;
}

export interface TransactionsLedgerProjection {
  readonly totalTransactions: number;
  readonly successCount: number;
  readonly failedCount: number;
  readonly refundedCount: number;
  readonly grossAmount: number;
  readonly totalFees: number;
  readonly netSettledAmount: number;
  readonly items: readonly SuperadminPaymentTransactionRecord[];
}
