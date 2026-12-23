// FLOW: Feature source -> superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsTypes.ts -> local type contract -> component/API/hook consumers.
/** Responsibility: Superadmin Billing & Promotions Types; defines module-owned type contracts. */
export interface SuperadminBillingInvoiceSample {
  id: string;
  tenant: string;
  date: string;
  amount: number;
  status: 'Paid' | 'Overdue';
  method: string;
  gst: string;
}

export type PromotionUiStatus = 'Active' | 'Inactive' | 'Expired';

export interface SuperadminBillingPromoSample {
  id: string;
  code: string;
  description?: string | null;
  discount: string;
  discountAmountMinor?: number;
  discountCurrencyCode?: string;
  expiry: string;
  uses: number;
  maxUses: number;
  isExhausted?: boolean;
  applicablePlanIds?: readonly string[] | null;
  status: PromotionUiStatus;
}
