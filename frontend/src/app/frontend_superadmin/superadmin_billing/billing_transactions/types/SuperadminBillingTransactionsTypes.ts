// RESPONSIBILITY: Module-local types for superadmin_billing/billing_transactions.
export interface SuperadminPaymentTransaction {
  id: string;
  invoiceId: string;
  tenant: string;
  date: string;
  amount: number;
  fee: number;
  netAmount: number;
  method: 'UPI' | 'Card' | 'Netbanking' | 'Direct Transfer';
  gateway: 'Razorpay' | 'Stripe' | 'Cashfree' | 'Dynamic UPI QR';
  utr: string;
  status: 'Success' | 'Failed' | 'Refunded' | 'Pending';
  failureReason?: string;
}
