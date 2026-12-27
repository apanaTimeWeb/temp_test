// RESPONSIBILITY: Pure BigInt minor-unit conversion and domain mapping for manager finance auto-suspend (Rule 89).
// FLOW: repositories -> ManagerFinanceAutoSuspendMapper -> domain models

import { ManagerFinanceAutoSuspendValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';

import type { ManagerFinanceAutoSuspendItemDomain } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';
import type { ManagerAutoSuspendRow } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-types/manager-finance-auto-suspend.types.js';

export function parseSafeDueMinor(raw: string | number | null | undefined): number {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerFinanceAutoSuspendValidationException('Invalid minor-unit dueFeeMinor');
  }
  const big = BigInt(str);
  if (big < 0n) return 0;
  if (big > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerFinanceAutoSuspendValidationException('dueFeeMinor exceeds safe integer precision');
  }
  return Number(big);
}

export class ManagerFinanceAutoSuspendMapper {
  static toDomain(row: ManagerAutoSuspendRow): ManagerFinanceAutoSuspendItemDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      smartId: row.smartId ?? '',
      studentName: row.studentName,
      phone: row.phone ?? '',
      seatCode: row.seatCode ?? null,
      shift: row.shift,
      lastPaymentDate: row.lastPaymentDate ?? null,
      daysOverdue: Number(row.daysOverdue ?? 0),
      suspendedSince: row.suspendedSince ?? null,
      status: row.status,
      feeStatus: row.feeStatus,
      dueFeeMinor: parseSafeDueMinor(row.dueFeeMinorText),
      consecutiveAbsentDays: Number(row.consecutiveAbsentDays ?? 0),
      expiryDate: row.expiryDate ?? null,
      hasActivePaymentPromise: Boolean(row.hasActivePaymentPromise),
      reason: row.reason,
    };
  }
}
