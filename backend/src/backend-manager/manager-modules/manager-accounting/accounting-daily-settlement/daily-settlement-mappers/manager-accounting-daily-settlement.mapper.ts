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

const CSV_FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]|^[\t\r]/;
const MAX_SAFE_BI = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE_BI = BigInt(Number.MIN_SAFE_INTEGER);

/** Validates a BigInt minor-unit value fits within JavaScript safe integer bounds. */
export function bigIntToSafeMinor(bi: bigint, field: string): number {
  if (bi > MAX_SAFE_BI || bi < MIN_SAFE_BI) {
    throw new ManagerAccountingDailySettlementValidationException(`Amount overflow detected for ${field}`);
  }
  return Number(bi);
}

/** Parses PostgreSQL BIGINT/INTEGER values strictly into safe JavaScript integers without int32 truncation. */
export function parseSafeMinorInt(value: string | number | null | undefined, field: string): number {
  if (value === null || value === undefined || value === '') return 0;
  const bi = typeof value === 'number' ? BigInt(Math.trunc(value)) : BigInt(String(value).trim());
  return bigIntToSafeMinor(bi, field);
}

/** Formats minor-unit integer amounts into major-unit decimal strings (e.g. 500000 -> "5000.00") for CA-friendly CSV exports. */
export function formatMinorToMajorCsv(minor: number, currency = 'INR'): string {
  const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(minor));
  if (digits === 0) return `${sign}${abs}`;
  const divisor = 10 ** digits;
  const whole = Math.floor(abs / divisor);
  const frac = String(abs % divisor).padStart(digits, '0');
  return `${sign}${whole}.${frac}`;
}

/** Escapes a CSV cell per RFC 4180 and neutralizes spreadsheet formula injection (Rule 17/46). */
export function escapeCsvCell(raw: string): string {
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Pure mapper converting a DB settlement row into ManagerDailySettlementDomain. */
export class ManagerAccountingDailySettlementMapper {
  static toDomain(row: ManagerDailySettlementRow): ManagerDailySettlementDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      settlementDate: row.settlementDate,
      shiftName: row.shiftName,
      managerId: row.managerId ?? null,
      managerName: row.managerName?.trim() || '',
      openingCashMinor: parseSafeMinorInt(row.openingCashMinor, 'openingCashMinor'),
      cashCollectedMinor: parseSafeMinorInt(row.cashCollectedMinor, 'cashCollectedMinor'),
      upiCollectedMinor: parseSafeMinorInt(row.upiCollectedMinor, 'upiCollectedMinor'),
      cardCollectedMinor: parseSafeMinorInt(row.cardCollectedMinor, 'cardCollectedMinor'),
      bankCollectedMinor: parseSafeMinorInt(row.bankCollectedMinor, 'bankCollectedMinor'),
      expensesPaidMinor: parseSafeMinorInt(row.expensesPaidMinor, 'expensesPaidMinor'),
      expectedClosingCashMinor: parseSafeMinorInt(row.expectedClosingCashMinor, 'expectedClosingCashMinor'),
      actualHandoverCashMinor: parseSafeMinorInt(row.actualHandoverCashMinor, 'actualHandoverCashMinor'),
      retainedFloatMinor: parseSafeMinorInt(row.retainedFloatMinor, 'retainedFloatMinor'),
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
    const totalCardCollectedMinor = parseSafeMinorInt(row?.totalCardCollectedMinor, 'totalCardCollectedMinor');
    const totalBankCollectedMinor = parseSafeMinorInt(row?.totalBankCollectedMinor, 'totalBankCollectedMinor');
    const totalExpensesMinor = parseSafeMinorInt(row?.totalExpensesMinor, 'totalExpensesMinor');
    const netExpectedCashMinor = bigIntToSafeMinor(
      BigInt(totalCashCollectedMinor) - BigInt(totalExpensesMinor),
      'netExpectedCashMinor',
    );
    return {
      totalCashCollectedMinor,
      totalUpiCollectedMinor,
      totalCardCollectedMinor,
      totalBankCollectedMinor,
      totalExpensesMinor,
      netExpectedCashMinor,
      pendingCount: Number(row?.pendingCount ?? 0),
      ...(row?.pendingApprovalCount !== undefined ? { pendingApprovalCount: Number(row.pendingApprovalCount) } : {}),
      ...(row?.discrepancyCount !== undefined ? { discrepancyCount: Number(row.discrepancyCount) } : {}),
      settledCount: Number(row?.settledCount ?? 0),
      ...(row?.currency ? { currency: row.currency } : {}),
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
