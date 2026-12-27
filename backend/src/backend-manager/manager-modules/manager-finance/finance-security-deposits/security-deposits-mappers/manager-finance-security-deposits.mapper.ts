// RESPONSIBILITY: Pure BigInt minor-unit helpers and domain mapper for security deposits (Rule 89).
// FLOW: repositories -> manager-finance-security-deposits.mapper.ts -> ManagerFinanceSecurityDepositDomain

import { ManagerFinanceSecurityDepositsValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-exceptions/manager-finance-security-deposits.exceptions.js';

import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';
import type { ManagerDepositSqlRow } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-types/manager-finance-security-deposits.types.js';

export function parseSafeDepositMinor(raw: string | number | null | undefined, field: string): bigint {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerFinanceSecurityDepositsValidationException(`Invalid minor-unit integer for ${field}`);
  }
  return BigInt(str);
}

export function depositMinorToSafeNumber(value: bigint, field: string): number {
  if (value < 0n) return 0;
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerFinanceSecurityDepositsValidationException(`${field} exceeds safe integer precision`);
  }
  return Number(value);
}

export class ManagerFinanceSecurityDepositsMapper {
  static toDomain(row: ManagerDepositSqlRow): ManagerFinanceSecurityDepositDomain {
    const depositBig = parseSafeDepositMinor(row.depositAmountMinorText, 'depositAmountMinor');
    const deductionBig = parseSafeDepositMinor(row.deductionAmountMinorText, 'deductionAmountMinor');
    const refundableBig = depositBig > deductionBig ? depositBig - deductionBig : 0n;
    return {
      id: row.id,
      branchId: row.branchId,
      memberId: row.memberId,
      smartId: row.smartId ?? '',
      studentName: row.studentName,
      depositAmountMinor: depositMinorToSafeNumber(depositBig, 'depositAmountMinor'),
      deductionAmountMinor: depositMinorToSafeNumber(deductionBig, 'deductionAmountMinor'),
      refundableMinor: depositMinorToSafeNumber(refundableBig, 'refundableMinor'),
      currency: row.currency || 'INR',
      collectedBy: row.collectedBy ?? null,
      deductionReason: row.deductionReason ?? null,
      collectedDate: row.collectedDate ?? null,
      refundedDate: row.refundedDate ?? null,
      seatCode: row.seatCode ?? null,
      status: row.status,
      ...(row.lostKeyFeeMinorText !== undefined && row.lostKeyFeeMinorText !== null
        ? { lostKeyFeeMinor: depositMinorToSafeNumber(parseSafeDepositMinor(row.lostKeyFeeMinorText, 'lostKeyFeeMinor'), 'lostKeyFeeMinor') }
        : {}),
    };
  }
}
