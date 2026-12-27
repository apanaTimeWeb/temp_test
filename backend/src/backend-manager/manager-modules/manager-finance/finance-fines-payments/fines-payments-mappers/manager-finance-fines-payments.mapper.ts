// RESPONSIBILITY: Pure BigInt minor-unit helpers and domain mapper for manager fines and payments (Rule 89).
// FLOW: repositories -> manager-finance-fines-payments.mapper.ts -> ManagerFinanceFineDomain

import { ManagerFinanceFinesPaymentsValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-exceptions/manager-finance-fines-payments.exceptions.js';

import type { ManagerFinanceFineDomain } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-domain/manager-finance-fines-payments.domain.js';
import type { ManagerFineSqlRow } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-types/manager-finance-fines-payments.types.js';

export function parseSafeFineMinor(raw: string | number | null | undefined, field: string): bigint {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerFinanceFinesPaymentsValidationException(`Invalid minor-unit integer for ${field}`);
  }
  return BigInt(str);
}

export function fineMinorToSafeNumber(value: bigint, field: string): number {
  if (value < 0n) return 0;
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerFinanceFinesPaymentsValidationException(`${field} exceeds safe integer precision`);
  }
  return Number(value);
}

export class ManagerFinanceFinesPaymentsMapper {
  static toDomain(row: ManagerFineSqlRow): ManagerFinanceFineDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      memberId: row.memberId,
      smartId: row.smartId ?? '',
      studentName: row.studentName,
      phone: row.phone ?? null,
      email: row.email ?? null,
      planName: row.planName ?? null,
      paymentId: row.paymentId ?? null,
      receiptNumber: row.receiptNumber ?? null,
      txnId: row.txnId ?? null,
      paymentMode: row.paymentMode ?? null,
      collectedBy: row.collectedBy ?? null,
      fineType: row.fineType,
      amountMinor: fineMinorToSafeNumber(parseSafeFineMinor(row.amountMinorText, 'amountMinor'), 'amountMinor'),
      waivedMinor: fineMinorToSafeNumber(parseSafeFineMinor(row.waivedMinorText, 'waivedMinor'), 'waivedMinor'),
      paidMinor: fineMinorToSafeNumber(parseSafeFineMinor(row.paidMinorText, 'paidMinor'), 'paidMinor'),
      currency: row.currency || 'INR',
      daysOverdue: Number(row.daysOverdue ?? 0),
      dueDate: row.dueDate ?? null,
      waiveReason: row.waiveReason ?? null,
      status: row.status,
      paidAt: row.paidAt ?? null,
      addToRenewal: Boolean(row.addToRenewal),
    };
  }
}
