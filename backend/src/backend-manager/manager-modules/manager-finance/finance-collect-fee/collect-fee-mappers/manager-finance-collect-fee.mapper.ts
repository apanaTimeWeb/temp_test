// RESPONSIBILITY: Pure BigInt minor-unit arithmetic and domain mappers for manager fee collection (Rule 89).
// FLOW: repositories -> manager-finance-collect-fee.mapper.ts -> domain models

import { ManagerFinanceCollectFeeValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';

import type {
  ManagerCollectFeeLookupItemDomain,
  ManagerCollectFeeStudentPlanDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  ManagerCollectFeeLookupRow,
  ManagerCollectFeeStudentPlanRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

export function parseSafeMinorBigInt(raw: string | number | null | undefined, field: string): bigint {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerFinanceCollectFeeValidationException(`Invalid minor-unit integer for ${field}`);
  }
  return BigInt(str);
}

export function bigIntMinorToSafeNumber(value: bigint, field: string): number {
  if (value < 0n) return 0;
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerFinanceCollectFeeValidationException(`${field} exceeds safe integer precision`);
  }
  return Number(value);
}

function getCollectFeeCurrencyFactor(currency = 'INR'): bigint {
  const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
  try {
    const digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
    return 10n ** BigInt(digits);
  } catch {
    return 100n;
  }
}

export function computeCouponDiscountMinor(
  discountType: 'FLAT' | 'PERCENT',
  discountValue: number,
  amountMinor: number,
  currency = 'INR',
): number {
  const val = BigInt(Math.max(0, Math.trunc(discountValue)));
  const amt = BigInt(Math.max(0, Math.trunc(amountMinor)));
  const raw = discountType === 'FLAT' ? val * getCollectFeeCurrencyFactor(currency) : (amt * val + 50n) / 100n;
  const clamped = amt > 0n && raw > amt ? amt : raw;
  return bigIntMinorToSafeNumber(clamped, 'discountMinor');
}

export function computeCouponCreditMinor(
  discountType: 'FLAT' | 'PERCENT',
  discountValue: number,
  paidAmountMinor: number,
  currency = 'INR',
): bigint {
  const val = BigInt(Math.max(0, Math.trunc(discountValue)));
  const paid = BigInt(Math.max(0, Math.trunc(paidAmountMinor)));
  if (discountType === 'FLAT') return val * getCollectFeeCurrencyFactor(currency);
  if (val >= 100n) return 0n;
  const denom = 100n - val;
  const gross = (paid * 100n + denom / 2n) / denom;
  return gross > paid ? gross - paid : 0n;
}

export class ManagerFinanceCollectFeeMapper {
  static toLookupDomain(row: ManagerCollectFeeLookupRow): ManagerCollectFeeLookupItemDomain {
    return {
      id: row.id,
      smartId: row.smartId ?? '',
      name: row.name,
      phone: row.phone ?? '',
      branchId: row.branchId,
      planName: row.planName ?? null,
      shiftName: row.shiftName,
      seatNumber: row.seatNumber,
      validUpto: row.validUpto ?? null,
      status: row.status,
      dueFeeMinor: bigIntMinorToSafeNumber(parseSafeMinorBigInt(row.dueFeeMinorText, 'dueFeeMinor'), 'dueFeeMinor'),
      totalPaidMinor: bigIntMinorToSafeNumber(parseSafeMinorBigInt(row.totalPaidMinorText, 'totalPaidMinor'), 'totalPaidMinor'),
      currency: row.currency || 'INR',
      feeStatus: row.feeStatus,
    };
  }

  static toStudentPlanDomain(row: ManagerCollectFeeStudentPlanRow): ManagerCollectFeeStudentPlanDomain {
    return {
      studentId: row.studentId,
      smartId: row.smartId ?? '',
      name: row.name,
      planId: row.planId ?? null,
      planName: row.planName ?? null,
      planPriceMinor: bigIntMinorToSafeNumber(parseSafeMinorBigInt(row.planPriceMinorText, 'planPriceMinor'), 'planPriceMinor'),
      dueFeeMinor: bigIntMinorToSafeNumber(parseSafeMinorBigInt(row.dueFeeMinorText, 'dueFeeMinor'), 'dueFeeMinor'),
      currency: row.currency || 'INR',
      expiryDate: row.expiryDate ?? null,
    };
  }
}
