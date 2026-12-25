export interface ReferralPayoutVoucher {
  voucherId: string;
  referrerId: number;
  studentName: string;
  smartId: string;
  studentPhone?: string;
  branch: string;
  amountMinor: number;
  currency?: string;
  mode: 'fee_adjustment' | 'cash_upi';
  subChannel?: string;
  utrReference?: string;
  studentUpi?: string;
  invoiceCreditNote?: string;
  disbursedAt: string;
  authorizedBy: string;
  notes: string;
}

export type AdminFinanceDemoReferrer = {
  id: number;
  name: string;
  smartId: string;
  referredNames: string[];
  bonusEarned: number;
  redeemed: number;
  balance: number;
  currency?: string;
  branchId?: string;
  branch?: string;
  phone?: string;
  latestVoucher?: ReferralPayoutVoucher;
};
