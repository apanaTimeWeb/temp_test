// RESPONSIBILITY: Typed SQL-row-to-domain mapper and LIKE-pattern helper for seat gap reports (Rule 89, Rule 73, Rule 92).
// FLOW: AdminAccountingSeatGapReportRepository -> AdminAccountingSeatGapReportMapper -> AdminAccountingSeatGapSummaryDomain

import {
  ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_CURRENCY,
  AdminSeatGapDbStatus,
  AdminSeatGapReportStatus,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-constants/admin-accounting-seat-gap-report.constants.js';

import type {
  AdminAccountingSeatGapRowDomain,
  AdminAccountingSeatGapStatus,
  AdminAccountingSeatGapSummaryDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-domain/admin-accounting-seat-gap-report.domain.js';
import type { SeatGapSqlRow } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-types/admin-accounting-seat-gap-report.types.js';

/** Escapes SQL LIKE wildcards so user search and shift filters match literally. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export class AdminAccountingSeatGapReportMapper {
  /** Maps raw seat-gap SQL rows into BigInt-exact domain summary and row records. */
  static toDomain(rawRows: readonly SeatGapSqlRow[]): AdminAccountingSeatGapSummaryDomain {
    let vacantSeats = 0;
    let maintenanceSeats = 0;
    let totalLoss = 0n;
    const currency = rawRows[0]?.currency ?? ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_CURRENCY;

    const rows: AdminAccountingSeatGapRowDomain[] = rawRows.map((row) => {
      const normalizedStatus: AdminAccountingSeatGapStatus =
        row.seat_status === AdminSeatGapDbStatus.FREE
          ? AdminSeatGapReportStatus.VACANT
          : AdminSeatGapReportStatus.MAINTENANCE;
      if (normalizedStatus === AdminSeatGapReportStatus.VACANT) vacantSeats += 1;
      else maintenanceSeats += 1;

      const monthlyMinor = BigInt(row.monthly_price_minor ?? '0');
      const dailyMinor = monthlyMinor > 0n ? monthlyMinor / 30n : 0n;
      const lossMinor = dailyMinor * BigInt(Math.max(0, row.gap_days));
      totalLoss += lossMinor;

      return {
        seatId: row.seat_id,
        seatCode: row.seat_code,
        branchId: row.branch_id,
        branchName: row.branch_name ?? 'Branch',
        shiftId: row.shift_id,
        shiftName: row.shift_name ?? 'Unassigned',
        floorLabel: row.floor_label,
        lastOccupiedDate: row.last_occupied_date,
        gapDays: row.gap_days,
        estimatedDailyRateMinor: dailyMinor.toString(),
        revenueLossMinor: lossMinor.toString(),
        status: normalizedStatus,
      };
    });

    return {
      totalGapSeats: rows.length,
      vacantSeats,
      maintenanceSeats,
      totalRevenueLossMinor: totalLoss.toString(),
      currency,
      rows,
    };
  }
}
