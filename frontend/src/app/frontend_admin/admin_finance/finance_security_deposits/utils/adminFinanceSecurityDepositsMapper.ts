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
  const rawName = r.memberName ?? r.studentName;
  const rawCode = r.memberCode ?? r.smartId;
  const rawBranch = r.branchName ?? r.branch ?? selectedBranchName;
  return {
    id: numericId,
    studentName: displayValue(typeof rawName === 'string' ? rawName : rawName != null ? String(rawName) : null),
    smartId: displayValue(typeof rawCode === 'string' ? rawCode : rawCode != null ? String(rawCode) : null),
    depositAmount: r.amountMinor !== undefined ? Math.round(Number(r.amountMinor) / 100) : Number(r.depositAmount ?? 0),
    collectedBy: displayValue(typeof r.collectedBy === 'string' ? r.collectedBy : null),
    collectedDate: String(r.collectedDate ?? r.createdAt ?? '').slice(0, 10),
    deductionAmount: r.deductedMinor !== undefined ? Math.round(Number(r.deductedMinor) / 100) : Number(r.deductionAmount ?? 0),
    deductionReason: r.deductionReason ? String(r.deductionReason) : undefined,
    status,
    refundedDate: r.refundedDate ? String(r.refundedDate).slice(0, 10) : undefined,
    seat: r.seatNumber ? String(r.seatNumber) : r.seat ? String(r.seat) : undefined,
    phone: r.phone ? String(r.phone) : undefined,
    branch: displayValue(typeof rawBranch === 'string' ? rawBranch : null),
  };
}
