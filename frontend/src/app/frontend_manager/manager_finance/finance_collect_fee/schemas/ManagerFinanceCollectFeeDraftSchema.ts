import { z } from 'zod';

/** Client-side preview draft only. This schema is not a payment API contract. */
export const managerFinanceCollectFeeDraftSchema = z.object({
  member: z.string().trim().min(1, 'validation_field_required'),
  amount: z.string().trim().regex(/^\d+(?:\.\d{1,2})?$/, 'enter_valid_amount').refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0, 'enter_valid_amount'),
  mode: z.enum(['cash', 'upi', 'card', 'bank']),
  txnId: z.string(),
  couponCode: z.string(),
  lateFee: z.string().trim().refine((value) => value === '' || (/^\d+(?:\.\d{1,2})?$/.test(value) && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 50000), 'enter_valid_amount'),
  monthsToRenew: z.string().min(1),
  remark: z.string().max(255),
  feeCategory: z.string().optional().default('seat_fee'),
  collectionType: z.enum(['monthly', 'dues', 'fine', 'partial', 'locker']).optional().default('monthly'),
  billingMonth: z.string().optional().default(''),
  paymentDate: z.string().optional().default(''),
  promisedDate: z.string().optional().default(''),
}).superRefine((draft, context) => {
  const baseAmt = Number(draft.amount) || 0;
  const fineAmt = draft.lateFee.trim() ? Number(draft.lateFee) || 0 : 0;
  if (baseAmt + fineAmt <= 0) {
    context.addIssue({ code: 'custom', path: ['amount'], message: 'enter_valid_amount' });
  }
  if (draft.mode !== 'cash' && !draft.txnId.trim()) {
    context.addIssue({ code: 'custom', path: ['txnId'], message: 'transaction_reference_required' });
  }
});

export type ManagerFinanceCollectFeeDraft = z.infer<typeof managerFinanceCollectFeeDraftSchema>;
