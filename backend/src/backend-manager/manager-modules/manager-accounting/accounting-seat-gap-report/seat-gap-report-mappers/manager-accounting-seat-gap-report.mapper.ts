// RESPONSIBILITY: Pure row-to-domain mapper with BigInt revenue gap math and CSV injection sanitizer (Rules 70, 73, 89).
// FLOW: ManagerAccountingSeatGapReportReadRepository | Service -> ManagerAccountingSeatGapReportMapper -> Domain / CSV

import { MANAGER_SEAT_GAP_DEFAULT_CURRENCY } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';
import { ManagerAccountingSeatGapValidationException } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/manager-accounting-seat-gap-report.exceptions.js';

import type { ManagerSeatGapReportRowDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-domain/manager-accounting-seat-gap-report.domain.js';
import type { SeatGapSqlRow } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-types/manager-accounting-seat-gap-report.types.js';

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
 * Pure mapper computing physical seat vacancy gap days and estimated revenue loss strictly using BigInt math (MGR-28.1 parity with Admin).
 */
export class ManagerAccountingSeatGapReportMapper {
  static toDomain(row: SeatGapSqlRow): ManagerSeatGapReportRowDomain {
    const gapDays = Math.max(0, Number(row.gap_days ?? 0));
    const rateBi = BigInt(String(row.monthly_rate_minor ?? '0').trim() || '0');
    const lossBi = rateBi > 0n && gapDays > 0 ? (rateBi * BigInt(gapDays)) / 30n : 0n;
    const isMaintenance = ['MAINTENANCE', 'BROKEN'].includes(String(row.seat_status ?? '').trim().toUpperCase());
    const floorLabel = row.floor_label?.trim() || null;
    const lossMinor = parseSafeMinorBigInt(lossBi, 'revenueLossMinor');

    return {
      id: row.seat_id,
      seatId: row.seat_id,
      seatCode: row.seat_code,
      seatNo: row.seat_code,
      shiftId: row.shift_id ?? null,
      shiftName: row.shift_name?.trim() || 'Unassigned',
      branchId: row.branch_id,
      ...(row.timing ? { timing: row.timing } : {}),
      floor: floorLabel ?? '',
      floorLabel,
      lastOccupied: row.last_occupied_date,
      lastOccupiedDate: row.last_occupied_date,
      gapDays,
      monthlyRateMinor: parseSafeMinorBigInt(rateBi, 'monthlyRateMinor'),
      revenueLossMinor: lossMinor,
      revenueGapMinor: lossMinor,
      currency: row.currency || MANAGER_SEAT_GAP_DEFAULT_CURRENCY,
      status: isMaintenance ? 'maintenance' : 'vacant',
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
