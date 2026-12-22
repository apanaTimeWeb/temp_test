// RESPONSIBILITY: Pure row-to-domain mapper, safe BigInt minor-unit conversion, and CSV injection sanitizer (Rules 70, 73, 89).
// FLOW: ManagerAccountingDailySettlementRepositoryBase | Service -> ManagerAccountingDailySettlementMapper -> Domain / CSV

import { ManagerAccountingDailySettlementValidationException } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-exceptions/manager-accounting-daily-settlement.exceptions.js';

import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type {
  ManagerDailySettlementKpiRow,
  ManagerDailySettlementRow,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-types/manager-accounting-daily-settlement.types.js';

const CSV_FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Parses PostgreSQL BIGINT/INTEGER values strictly into safe JavaScript integers without int32 truncation.
 * @param value - Raw numeric or string value returned by pg driver.
 * @param field - Field name for error context.
 * @returns Safe integer minor-unit amount.
 */
export function parseSafeMinorInt(value: string | number | null | undefined, field: string): number {
  if (value === null || value === undefined || value === '') return 0;
  const bi = typeof value === 'number' ? BigInt(Math.trunc(value)) : BigInt(String(value).trim());
  if (bi > BigInt(Number.MAX_SAFE_INTEGER) || bi < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new ManagerAccountingDailySettlementValidationException(`Amount overflow detected for ${field}`);
  }
  return Number(bi);
}

/**
 * Escapes a CSV cell per RFC 4180 and neutralizes spreadsheet formula injection (Rule 17/46).
 * @param raw - Raw string value to export.
 * @returns Quoted, formula-safe CSV cell.
 */
export function escapeCsvCell(raw: string): string {
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Pure mapper converting a DB settlement row into ManagerDailySettlementDomain.
 */
export class ManagerAccountingDailySettlementMapper {
  static toDomain(row: ManagerDailySettlementRow): ManagerDailySettlementDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      settlementDate: row.settlementDate,
      shiftName: row.shiftName,
      managerId: row.managerId ?? null,
      managerName: row.managerName ?? 'Branch Manager',
      openingCashMinor: parseSafeMinorInt(row.openingCashMinor, 'openingCashMinor'),
      cashCollectedMinor: parseSafeMinorInt(row.cashCollectedMinor, 'cashCollectedMinor'),
      upiCollectedMinor: parseSafeMinorInt(row.upiCollectedMinor, 'upiCollectedMinor'),
      expensesPaidMinor: parseSafeMinorInt(row.expensesPaidMinor, 'expensesPaidMinor'),
      expectedClosingCashMinor: parseSafeMinorInt(row.expectedClosingCashMinor, 'expectedClosingCashMinor'),
      actualHandoverCashMinor: parseSafeMinorInt(row.actualHandoverCashMinor, 'actualHandoverCashMinor'),
      differenceMinor: parseSafeMinorInt(row.differenceMinor, 'differenceMinor'),
      currency: row.currency,
      bankDepositSlipUrl: row.bankDepositSlipUrl ?? null,
      bankReferenceNumber: row.bankReferenceNumber ?? null,
      managerNotes: row.managerNotes ?? null,
      status: row.status,
    };
  }

  static toKpisDomain(row: ManagerDailySettlementKpiRow | undefined): ManagerDailySettlementKpisDomain {
    const totalCashCollectedMinor = parseSafeMinorInt(row?.totalCashCollectedMinor, 'totalCashCollectedMinor');
    const totalUpiCollectedMinor = parseSafeMinorInt(row?.totalUpiCollectedMinor, 'totalUpiCollectedMinor');
    const totalExpensesMinor = parseSafeMinorInt(row?.totalExpensesMinor, 'totalExpensesMinor');
    const netExpectedCashMinor = Number(BigInt(totalCashCollectedMinor) - BigInt(totalExpensesMinor));
    return {
      totalCashCollectedMinor,
      totalUpiCollectedMinor,
      totalExpensesMinor,
      netExpectedCashMinor,
      pendingCount: Number(row?.pendingCount ?? 0),
      settledCount: Number(row?.settledCount ?? 0),
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
