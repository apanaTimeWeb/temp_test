import { managerFinanceCollectFeeDraftSchema } from '@/app/frontend_manager/manager_finance/finance_collect_fee/schemas/ManagerFinanceCollectFeeDraftSchema';
import { computeCollectionReconciliation } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeReconciliation';
import { describe, expect, it } from 'vitest';

const validDraft = { member: 'student-1', amount: '125.50', mode: 'cash' as const, txnId: '', couponCode: '', lateFee: '', monthsToRenew: '1' as const, remark: '' };

describe('managerFinanceCollectFeeDraftSchema', () => {
  it('accepts a valid preview draft without authorizing payment', () => {
    expect(managerFinanceCollectFeeDraftSchema.safeParse(validDraft).success).toBe(true);
  });

  it('rejects malformed, non-finite, and over-precision amounts', () => {
    for (const amount of ['', 'NaN', 'Infinity', '-1', '1.234', '1e3']) {
      expect(managerFinanceCollectFeeDraftSchema.safeParse({ ...validDraft, amount }).success).toBe(false);
    }
  });

  it('requires a transaction reference for non-cash modes', () => {
    expect(managerFinanceCollectFeeDraftSchema.safeParse({ ...validDraft, mode: 'upi' }).success).toBe(false);
    expect(managerFinanceCollectFeeDraftSchema.safeParse({ ...validDraft, mode: 'upi', txnId: 'txn-demo' }).success).toBe(true);
  });

  it('enforces maximum constraint on late fee', () => {
    expect(managerFinanceCollectFeeDraftSchema.safeParse({ ...validDraft, lateFee: '500' }).success).toBe(true);
    expect(managerFinanceCollectFeeDraftSchema.safeParse({ ...validDraft, lateFee: '50000' }).success).toBe(true);
    expect(managerFinanceCollectFeeDraftSchema.safeParse({ ...validDraft, lateFee: '50001' }).success).toBe(false);
  });

  it('accepts fine-only collection (amount=0, lateFee=200), rejects zero total, and matches BE due math', () => {
    expect(managerFinanceCollectFeeDraftSchema.safeParse({ ...validDraft, amount: '0', lateFee: '200', collectionType: 'fine' }).success).toBe(true);
    expect(managerFinanceCollectFeeDraftSchema.safeParse({ ...validDraft, amount: '0', lateFee: '' }).success).toBe(false);
    expect(managerFinanceCollectFeeDraftSchema.safeParse({ ...validDraft, remark: 'x'.repeat(256) }).success).toBe(false);

    const fineOnly = computeCollectionReconciliation({
      amount: '0', lateFee: '200', couponDiscount: 0, studentDuePaise: 100000, cycleAmount: 1200,
    });
    expect(fineOnly.total).toBe(200);
    expect(fineOnly.isAmountInvalid).toBe(false);
    expect(fineOnly.remainingDuePaise).toBe(100000);
  });
});
