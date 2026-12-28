// RESPONSIBILITY: Pure BigInt minor-unit helpers and domain mapper for membership renewals (Rule 89).
// FLOW: repositories -> manager-finance-renewals.mapper.ts -> ManagerFinanceRenewalRowDomain

import { ManagerFinanceRenewalsValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';

import type { ManagerFinanceRenewalRowDomain } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type { ManagerRenewalSqlRow } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

export function parseSafeRenewalMinor(raw: string | number | null | undefined, field: string): bigint {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerFinanceRenewalsValidationException(`Invalid minor-unit integer for ${field}`);
  }
  return BigInt(str);
}

export function renewalMinorToSafeNumber(value: bigint, field: string): number {
  if (value < 0n) return 0;
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerFinanceRenewalsValidationException(`${field} exceeds safe integer precision`);
  }
  return Number(value);
}

export function addUtcDaysToIsoDate(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate.slice(0, 10)}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + Math.max(1, Math.trunc(days)));
  return dt.toISOString().slice(0, 10);
}

export class ManagerFinanceRenewalsMapper {
  static toDomain(row: ManagerRenewalSqlRow): ManagerFinanceRenewalRowDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      smartId: row.smartId ?? '',
      name: row.name,
      phone: row.phone ?? '',
      planId: row.planId ?? null,
      planName: row.planName,
      planPriceMinor: renewalMinorToSafeNumber(parseSafeRenewalMinor(row.planPriceMinorText, 'planPriceMinor'), 'planPriceMinor'),
      dueFeeMinor: renewalMinorToSafeNumber(parseSafeRenewalMinor(row.dueFeeMinorText, 'dueFeeMinor'), 'dueFeeMinor'),
      shiftId: row.shiftId ?? null,
      shiftName: row.shiftName,
      shiftMonthlyPriceMinor: row.shiftMonthlyPriceMinorText !== undefined && row.shiftMonthlyPriceMinorText !== null
        ? renewalMinorToSafeNumber(parseSafeRenewalMinor(row.shiftMonthlyPriceMinorText, 'shiftMonthlyPriceMinor'), 'shiftMonthlyPriceMinor')
        : 0,
      seatCode: row.seatCode,
      expiryDate: row.expiryDate,
      lastPaymentDate: row.lastPaymentDate ?? null,
      daysLeft: Number(row.daysLeft ?? 0),
      status: row.status,
      isSeatReleased: Boolean(row.isSeatReleased),
      currency: row.currency || 'INR',
    };
  }
}
