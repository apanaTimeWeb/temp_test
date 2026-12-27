// RESPONSIBILITY: Pure BigInt minor-unit helpers, safe UTC calendar-month arithmetic, and domain mapper (Rule 89).
// FLOW: repositories -> manager-finance-subscriptions.mapper.ts -> ManagerFinanceSubscriptionDomain

import { ManagerFinanceSubscriptionsValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';

import type { ManagerFinanceSubscriptionDomain } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-domain/manager-finance-subscriptions.domain.js';
import type { ManagerSubscriptionSqlRow } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-types/manager-finance-subscriptions.types.js';

export function parseSafeSubMinor(raw: string | number | null | undefined, field: string): bigint {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerFinanceSubscriptionsValidationException(`Invalid minor-unit integer for ${field}`);
  }
  return BigInt(str);
}

export function subMinorToSafeNumber(value: bigint, field: string): number {
  if (value < 0n) return 0;
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerFinanceSubscriptionsValidationException(`${field} exceeds safe integer precision`);
  }
  return Number(value);
}

/**
 * Adds calendar months to YYYY-MM-DD in UTC without day overflow (e.g. Jan 31 + 1m -> Feb 28/29).
 */
export function addCalendarMonthsUtc(dateIso: string, months: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!match) {
    throw new ManagerFinanceSubscriptionsValidationException(`Invalid ISO date: ${dateIso}`);
  }
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const targetMonthTotal = year * 12 + monthIdx + months;
  const targetYear = Math.floor(targetMonthTotal / 12);
  const targetMonthIdx = ((targetMonthTotal % 12) + 12) % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonthIdx + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, daysInTargetMonth);
  const dt = new Date(Date.UTC(targetYear, targetMonthIdx, clampedDay));
  return dt.toISOString().slice(0, 10);
}

export class ManagerFinanceSubscriptionsMapper {
  static toDomain(row: ManagerSubscriptionSqlRow): ManagerFinanceSubscriptionDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      memberId: row.memberId,
      smartId: row.smartId ?? '',
      studentName: row.studentName,
      planId: row.planId ?? '',
      planName: row.planName,
      planDurationDays: row.planDurationDays !== undefined && row.planDurationDays !== null ? Math.max(1, Number(row.planDurationDays) || 30) : 30,
      planPriceMinor: row.planPriceMinorText !== undefined && row.planPriceMinorText !== null ? subMinorToSafeNumber(parseSafeSubMinor(row.planPriceMinorText, 'planPriceMinor'), 'planPriceMinor') : undefined,
      shiftName: row.shiftName,
      startDate: row.startDate,
      endDate: row.endDate,
      baseAmountMinor: subMinorToSafeNumber(parseSafeSubMinor(row.baseAmountMinorText, 'baseAmountMinor'), 'baseAmountMinor'),
      discountMinor: subMinorToSafeNumber(parseSafeSubMinor(row.discountMinorText, 'discountMinor'), 'discountMinor'),
      totalAmountMinor: subMinorToSafeNumber(parseSafeSubMinor(row.totalAmountMinorText, 'totalAmountMinor'), 'totalAmountMinor'),
      paidAmountMinor: subMinorToSafeNumber(parseSafeSubMinor(row.paidAmountMinorText, 'paidAmountMinor'), 'paidAmountMinor'),
      dueAmountMinor: subMinorToSafeNumber(parseSafeSubMinor(row.dueAmountMinorText, 'dueAmountMinor'), 'dueAmountMinor'),
      currency: row.currency || 'INR',
      status: row.status,
      ...(row.memberStatus ? { memberStatus: row.memberStatus } : {}),
    };
  }
}
