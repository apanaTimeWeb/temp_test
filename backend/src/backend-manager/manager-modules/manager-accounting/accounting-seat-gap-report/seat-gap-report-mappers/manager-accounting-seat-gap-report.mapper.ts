// RESPONSIBILITY: Pure row-to-domain mapper with BigInt revenue gap math and CSV injection sanitizer (Rules 70, 73, 89).
// FLOW: ManagerAccountingSeatGapReportReadRepository | Service -> ManagerAccountingSeatGapReportMapper -> Domain / CSV

import { MANAGER_SEAT_GAP_DEFAULT_CURRENCY } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';
import { ManagerAccountingSeatGapValidationException } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/manager-accounting-seat-gap-report.exceptions.js';

import type { ManagerSeatGapReportRowDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-domain/manager-accounting-seat-gap-report.domain.js';
import type { ShiftGapSqlRow } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-types/manager-accounting-seat-gap-report.types.js';

const CSV_FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]|^[\t\r]/;
const ZERO_DECIMAL_CURRENCIES = new Set(['BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF']);

/**
 * Formats integer minor-unit amount as exact major-unit decimal string without float precision drift.
 */
export function formatMinorToMajorCsv(minor: number | bigint, currency = MANAGER_SEAT_GAP_DEFAULT_CURRENCY): string {
  const bi = typeof minor === 'bigint' ? minor : BigInt(Math.trunc(minor));
  const negative = bi < 0n;
  const abs = negative ? -bi : bi;
  if (ZERO_DECIMAL_CURRENCIES.has(currency.trim().toUpperCase())) {
    return `${negative ? '-' : ''}${abs.toString()}`;
  }
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return `${negative ? '-' : ''}${whole.toString()}.${frac}`;
}

/**
 * Safely parses a BigInt value into a JS safe integer minor-unit amount without float precision drift.
 */
export function parseSafeMinorBigInt(value: bigint | string | number, field: string): number {
  const bi = typeof value === 'bigint' ? value : BigInt(String(value ?? '0').trim() || '0');
  if (bi > BigInt(Number.MAX_SAFE_INTEGER) || bi < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new ManagerAccountingSeatGapValidationException(`Amount overflow detected for ${field}`);
  }
  return Number(bi);
}

/**
 * Escapes a CSV cell per RFC 4180 and neutralizes spreadsheet formula injection (Rule 17/46).
 */
export function escapeCsvCell(raw: string): string {
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Pure mapper computing shift occupancy %, actual, potential, and revenue gap strictly using BigInt math.
 */
export class ManagerAccountingSeatGapReportMapper {
  static toDomain(row: ShiftGapSqlRow): ManagerSeatGapReportRowDomain {
    const capacity = Math.max(0, Number(row.total_capacity ?? 0));
    const occupied = Math.max(0, Number(row.occupied_seats ?? 0));
    const vacantSeats = Math.max(0, capacity - occupied);
    const overbookedCount = Math.max(0, occupied - capacity);
    const unassignedBranchSeats = Math.max(0, Number(row.unassigned_branch_seats ?? 0));
    const occupancyPct = capacity > 0 ? Math.round((occupied / capacity) * 100) : 0;
    const rateBi = BigInt(String(row.monthly_rate_minor ?? '0').trim() || '0');
    const actualBi = BigInt(occupied) * rateBi;
    const potentialBi = BigInt(capacity) * rateBi;
    const gapBi = potentialBi > actualBi ? potentialBi - actualBi : 0n;

    return {
      shiftId: row.shift_id,
      shiftName: row.shift_name,
      branchId: row.branch_id,
      timing: row.timing,
      totalCapacity: capacity,
      occupiedSeats: occupied,
      vacantSeats,
      overbookedCount,
      ...(row.unassigned_branch_seats !== undefined ? { unassignedBranchSeats } : {}),
      occupancyPct,
      monthlyRateMinor: parseSafeMinorBigInt(rateBi, 'monthlyRateMinor'),
      actualRevenueMinor: parseSafeMinorBigInt(actualBi, 'actualRevenueMinor'),
      potentialRevenueMinor: parseSafeMinorBigInt(potentialBi, 'potentialRevenueMinor'),
      revenueGapMinor: parseSafeMinorBigInt(gapBi, 'revenueGapMinor'),
      currency: row.currency || MANAGER_SEAT_GAP_DEFAULT_CURRENCY,
      status: row.is_active === false ? 'maintenance' : 'vacant',
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
