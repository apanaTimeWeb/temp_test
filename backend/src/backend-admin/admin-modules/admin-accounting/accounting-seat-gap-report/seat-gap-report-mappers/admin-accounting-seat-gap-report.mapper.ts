// RESPONSIBILITY: Typed SQL-row-to-domain mapper and LIKE-pattern helper for seat gap reports (Rule 89, Rule 73, Rule 92).
// FLOW: AdminAccountingSeatGapReportRepository -> AdminAccountingSeatGapReportMapper -> AdminAccountingSeatGapSummaryDomain

import {
  ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_CURRENCY,
  AdminSeatGapDbStatus,
  AdminSeatGapReportStatus,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-constants/admin-accounting-seat-gap-report.constants.js';

import type {
  AdminAccountingSeatGapCurrencyTotal,
  AdminAccountingSeatGapRowDomain,
  AdminAccountingSeatGapStatus,
  AdminAccountingSeatGapSummaryDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-domain/admin-accounting-seat-gap-report.domain.js';
import type {
  SeatGapCurrencySummarySqlRow,
  SeatGapSqlRow,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-types/admin-accounting-seat-gap-report.types.js';

/** Escapes SQL LIKE wildcards so user search and shift filters match literally. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export class AdminAccountingSeatGapReportMapper {
  /** Maps raw seat-gap SQL rows into BigInt-exact domain summary and row records, preferring full-set SQL KPI aggregates when supplied. */
  static toDomain(
    rawRows: readonly SeatGapSqlRow[],
    offset = 0,
    fullCurrencySummaries?: readonly SeatGapCurrencySummarySqlRow[],
  ): AdminAccountingSeatGapSummaryDomain {
    let vacantSeats = 0;
    let maintenanceSeats = 0;
    const currency = rawRows[0]?.currency ?? fullCurrencySummaries?.[0]?.currency ?? ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_CURRENCY;
    const currencyBuckets = new Map<string, { totalGapSeats: number; vacantSeats: number; maintenanceSeats: number; loss: bigint }>();

    const rows: AdminAccountingSeatGapRowDomain[] = rawRows.map((row) => {
      const normalizedStatus: AdminAccountingSeatGapStatus =
        row.seat_status === AdminSeatGapDbStatus.FREE
          ? AdminSeatGapReportStatus.VACANT
          : AdminSeatGapReportStatus.MAINTENANCE;
      if (normalizedStatus === AdminSeatGapReportStatus.VACANT) vacantSeats += 1;
      else maintenanceSeats += 1;

      const rowCurrency = (row.currency ?? currency).trim().toUpperCase() || ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_CURRENCY;
      const monthlyMinor = BigInt(row.monthly_price_minor ?? '0');
      const gapDays = Math.max(0, row.gap_days);
      const dailyMinor = monthlyMinor > 0n ? monthlyMinor / 30n : 0n;
      const lossMinor = monthlyMinor > 0n && gapDays > 0 ? (monthlyMinor * BigInt(gapDays)) / 30n : 0n;
      const bucket = currencyBuckets.get(rowCurrency) ?? { totalGapSeats: 0, vacantSeats: 0, maintenanceSeats: 0, loss: 0n };
      bucket.totalGapSeats += 1;
      if (normalizedStatus === AdminSeatGapReportStatus.VACANT) bucket.vacantSeats += 1;
      else bucket.maintenanceSeats += 1;
      bucket.loss += lossMinor;
      currencyBuckets.set(rowCurrency, bucket);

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
        currency: rowCurrency,
        status: normalizedStatus,
      };
    });

    const hasFullSummaries = Array.isArray(fullCurrencySummaries) && fullCurrencySummaries.length > 0;
    const totalsByCurrency: AdminAccountingSeatGapCurrencyTotal[] = hasFullSummaries
      ? fullCurrencySummaries
          .map((s) => ({
            currency: (s.currency ?? currency).trim().toUpperCase() || ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_CURRENCY,
            totalGapSeats: Number(s.total_gap_seats ?? 0),
            vacantSeats: Number(s.vacant_seats ?? 0),
            maintenanceSeats: Number(s.maintenance_seats ?? 0),
            totalRevenueLossMinor: String(s.total_revenue_loss_minor ?? '0'),
          }))
          .sort((a, b) => a.currency.localeCompare(b.currency))
      : [...currencyBuckets.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([cur, b]) => ({
            currency: cur,
            totalGapSeats: b.totalGapSeats,
            vacantSeats: b.vacantSeats,
            maintenanceSeats: b.maintenanceSeats,
            totalRevenueLossMinor: b.loss.toString(),
          }));

    const aggTotalGapSeats = hasFullSummaries
      ? totalsByCurrency.reduce((acc, t) => acc + t.totalGapSeats, 0)
      : rows.length;
    const aggVacantSeats = hasFullSummaries
      ? totalsByCurrency.reduce((acc, t) => acc + t.vacantSeats, 0)
      : vacantSeats;
    const aggMaintenanceSeats = hasFullSummaries
      ? totalsByCurrency.reduce((acc, t) => acc + t.maintenanceSeats, 0)
      : maintenanceSeats;
    const primaryCur = currency.trim().toUpperCase() || ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_CURRENCY;
    const primaryLossStr = hasFullSummaries
      ? (totalsByCurrency.find((t) => t.currency === primaryCur)?.totalRevenueLossMinor ?? '0')
      : (currencyBuckets.get(primaryCur)?.loss ?? 0n).toString();
    const rawTotal = rawRows[0]?.total_count;
    const totalMatchingSeats = hasFullSummaries
      ? Math.max(offset + rows.length, aggTotalGapSeats)
      : rawTotal !== undefined && rawTotal !== null && Number.isFinite(Number(rawTotal))
        ? Math.max(offset + rows.length, Number(rawTotal))
        : offset + rows.length;
    return {
      totalGapSeats: aggTotalGapSeats,
      totalMatchingSeats,
      isTruncated: totalMatchingSeats > offset + rows.length,
      vacantSeats: aggVacantSeats,
      maintenanceSeats: aggMaintenanceSeats,
      totalRevenueLossMinor: primaryLossStr,
      currency: primaryCur,
      totalsByCurrency,
      rows,
    };
  }
}
