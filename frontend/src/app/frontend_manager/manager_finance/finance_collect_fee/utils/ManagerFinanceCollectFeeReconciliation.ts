export const INITIAL_COMPOSITE_ITEMS = [
  { id: 'seat_fee', label: 'Seat Monthly Fee', amount: 0, enabled: true },
  { id: 'locker_fee', label: 'Locker Rental Fee', amount: 0, enabled: false },
  { id: 'late_fine', label: 'Late Fine / Penalty', amount: 0, enabled: false },
  { id: 'reg_fee', label: 'Registration / Admission Fee', amount: 0, enabled: false },
];

function majorToMinorInt(major: number): number {
  if (!Number.isFinite(major) || major <= 0) return 0;
  const fixed = major.toFixed(2);
  const [whole, frac = '00'] = fixed.split('.');
  const big = BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
  return big > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(big);
}

export function computeCollectionReconciliation({
  amount,
  lateFee,
  couponDiscount,
  studentDuePaise,
  cycleAmount,
  collectionType,
}: {
  amount: string;
  lateFee: string;
  couponDiscount: number;
  studentDuePaise: number;
  cycleAmount: number;
  collectionType?: string;
}) {
  const baseAmount = Number.isFinite(Number(amount)) && amount.trim() !== '' ? Math.max(0, Number(amount)) : 0;
  const lateFeeAmt = Number.isFinite(Number(lateFee)) && lateFee.trim() !== '' ? Math.max(0, Number(lateFee)) : 0;
  const baseAfterDiscount = Math.max(0, baseAmount - couponDiscount);
  const baseAfterDiscountPaise = majorToMinorInt(baseAfterDiscount);
  const lateFeePaise = majorToMinorInt(lateFeeAmt);
  const totalPaise = baseAfterDiscountPaise + lateFeePaise;
  const total = totalPaise / 100;
  // Allow fine-only collection (amount='0', lateFee>'0') as long as total > 0.
  const isAmountInvalid = totalPaise <= 0;
  const studentDueMajor = studentDuePaise / 100;
  const targetReconciliationAmount = studentDueMajor > 0 ? studentDueMajor : cycleAmount;
  const targetPaise = studentDuePaise > 0
    ? studentDuePaise
    : (collectionType === 'partial' ? majorToMinorInt(cycleAmount) : 0);
  const appliedFeeCreditPaise = targetPaise > 0 ? baseAfterDiscountPaise + majorToMinorInt(couponDiscount) : 0;
  const isPartialPayment = targetPaise > 0 && baseAfterDiscountPaise > 0 && appliedFeeCreditPaise < targetPaise;
  const isFullPayment = studentDuePaise > 0 && baseAfterDiscountPaise === studentDuePaise;
  const isAdvancePayment = studentDuePaise > 0 && baseAfterDiscountPaise > studentDuePaise;
  // Match BE: remainingDue reduces only by base fee + coupon discount (never lateFeeAmt).
  const remainingDuePaise = targetPaise > 0 ? Math.max(0, targetPaise - appliedFeeCreditPaise) : 0;
  return {
    total,
    isAmountInvalid,
    studentDueMajor,
    targetReconciliationAmount,
    isPartialPayment,
    isFullPayment,
    isAdvancePayment,
    remainingDuePaise,
  };
}
