// RESPONSIBILITY: Pure BigInt minor-unit helpers and domain mappers for payment promises (Rule 89).
// FLOW: repositories -> manager-finance-payment-promises.mapper.ts -> domain models

import { ManagerFinancePaymentPromisesValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-exceptions/manager-finance-payment-promises.exceptions.js';

import type {
  ManagerFinancePaymentPromiseCandidateDomain,
  ManagerFinancePaymentPromiseDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-domain/manager-finance-payment-promises.domain.js';
import type {
  ManagerPtpCandidateSqlRow,
  ManagerPtpSqlRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-types/manager-finance-payment-promises.types.js';

export function parseSafePtpMinor(raw: string | number | null | undefined, field: string): bigint {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerFinancePaymentPromisesValidationException(`Invalid minor-unit integer for ${field}`);
  }
  return BigInt(str);
}

export function ptpMinorToSafeNumber(value: bigint, field: string): number {
  if (value < 0n) return 0;
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerFinancePaymentPromisesValidationException(`${field} exceeds safe integer precision`);
  }
  return Number(value);
}

export class ManagerFinancePaymentPromisesMapper {
  static toDomain(row: ManagerPtpSqlRow): ManagerFinancePaymentPromiseDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      memberId: row.memberId,
      smartId: row.smartId ?? '',
      studentName: row.studentName,
      phone: row.phone ?? '',
      promisedAmountMinor: ptpMinorToSafeNumber(parseSafePtpMinor(row.promisedAmountMinorText, 'promisedAmountMinor'), 'promisedAmountMinor'),
      currency: row.currency || 'INR',
      expectedDate: row.expectedDate,
      daysUntilDue: Number(row.daysUntilDue ?? 0),
      timesChanged: Number(row.timesChanged ?? 0),
      status: row.status,
      fulfilledDate: row.fulfilledDate ?? null,
      notes: row.notes ?? null,
    };
  }

  static toCandidateDomain(row: ManagerPtpCandidateSqlRow): ManagerFinancePaymentPromiseCandidateDomain {
    return {
      id: row.id,
      smartId: row.smartId ?? '',
      name: row.name,
      phone: row.phone ?? null,
      seat: row.seat ?? 'Unassigned',
      status: row.status,
      dueFeeMinor: ptpMinorToSafeNumber(parseSafePtpMinor(row.dueFeeMinorText, 'dueFeeMinor'), 'dueFeeMinor'),
    };
  }
}
