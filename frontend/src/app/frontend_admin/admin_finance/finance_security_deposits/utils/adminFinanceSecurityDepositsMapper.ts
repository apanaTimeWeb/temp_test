import type {
  AdminFinanceSecurityDeposit,
  SecurityDepositStatus,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { displayValue } from '@/lib/display_value';

export function mapDepositRow(
  r: Record<string, unknown>,
  idx: number,
  selectedBranchName: string | undefined,
  uuidMap: Record<number, string>,
): AdminFinanceSecurityDeposit {
  const numericId = typeof r.id === 'number' ? r.id : idx + 1;
  uuidMap[numericId] = String(r.id ?? numericId);
  const st = String(r.status ?? 'held').trim().toUpperCase();
  const status: SecurityDepositStatus =
    st === 'REFUNDED' || st === 'SETTLED' ? 'refunded' : st === 'FORFEITED' ? 'forfeited' : 'held';
  const rawName = r.studentName ?? r.memberName;
  const rawCode = r.smartId ?? r.memberCode;
  const rawBranch = r.branchName ?? r.branch ?? selectedBranchName;
  const rawDepositMinor = r.depositAmountMinor ?? r.amountMinor;
  const rawDeductionMinor = r.deductionAmountMinor ?? r.deductedMinor;
  const rawSeat = r.seatCode ?? r.seatNumber ?? r.seat;
  const rawPhone = r.studentPhone ?? r.phone;
  const rawLostKeyMinor = r.lostKeyFeeMinor ?? r.lostKeyFeeMinorText;
  const parsedLostKeyMinor =
    rawLostKeyMinor !== null && rawLostKeyMinor !== undefined && rawLostKeyMinor !== ''
      ? Number(rawLostKeyMinor)
      : NaN;
  const lostKeyFeeMinor = Number.isFinite(parsedLostKeyMinor) && parsedLostKeyMinor >= 0
    ? parsedLostKeyMinor / 100
    : null;
  const currency = typeof r.currency === 'string' && /^[A-Z]{3}$/.test(r.currency) ? r.currency : 'INR';
  return {
    id: numericId,
    studentName: displayValue(typeof rawName === 'string' ? rawName : rawName != null ? String(rawName) : null),
    smartId: displayValue(typeof rawCode === 'string' ? rawCode : rawCode != null ? String(rawCode) : null),
    depositAmount: rawDepositMinor !== undefined ? Number(rawDepositMinor) / 100 : Number(r.depositAmount ?? 0),
    currency,
    collectedBy: displayValue(typeof r.collectedBy === 'string' ? r.collectedBy : null),
    collectedDate: String(r.collectedDate ?? r.createdAt ?? '').slice(0, 10),
    deductionAmount: rawDeductionMinor !== undefined ? Number(rawDeductionMinor) / 100 : Number(r.deductionAmount ?? 0),
    deductionReason: r.deductionReason ? String(r.deductionReason) : undefined,
    status,
    refundedDate: r.refundedDate ? String(r.refundedDate).slice(0, 10) : undefined,
    seat: rawSeat ? String(rawSeat) : undefined,
    phone: rawPhone ? String(rawPhone) : undefined,
    branch: displayValue(typeof rawBranch === 'string' ? rawBranch : null),
    lostKeyFeeMinor,
  };
}
