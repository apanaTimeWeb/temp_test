// RESPONSIBILITY: Pure row-to-domain mapper with BigInt revenue gap math and CSV injection sanitizer (Rules 70, 73, 89).
// FLOW: ManagerAccountingSeatGapReportReadRepository | Service -> ManagerAccountingSeatGapReportMapper -> Domain / CSV

import { MANAGER_SEAT_GAP_DEFAULT_CURRENCY } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';
import { ManagerAccountingSeatGapValidationException } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/manager-accounting-seat-gap-report.exceptions.js';

import type { ManagerSeatGapReportRowDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-domain/manager-accounting-seat-gap-report.domain.js';
import type { ShiftGapSqlRow } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-types/manager-accounting-seat-gap-report.types.js';

const CSV_FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]/;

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
    const occupancyPct = capacity > 0 ? Math.min(100, Math.round((occupied / capacity) * 100)) : 0;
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
