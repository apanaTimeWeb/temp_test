// RESPONSIBILITY: Pure domain models for seat gap and revenue loss reporting.
// FLOW: AdminAccountingSeatGapReportQueryController | AdminAccountingSeatGapReportRepository | AdminAccountingSeatGapReportService -> admin-accounting-seat-gap-report.domain.ts

export type AdminAccountingSeatGapStatus = 'vacant' | 'maintenance';
export type AdminAccountingSeatGapRangePreset = 'today' | 'week' | 'month' | 'last_30_days';

export interface AdminAccountingSeatGapCurrencyTotal {
  readonly currency: string;
  readonly totalGapSeats: number;
  readonly vacantSeats: number;
  readonly maintenanceSeats: number;
  readonly totalRevenueLossMinor: string;
}

export interface AdminAccountingSeatGapRowDomain {
  readonly seatId: string;
  readonly seatCode: string;
  readonly branchId: string;
  readonly branchName: string;
  readonly shiftId: string | null;
  readonly shiftName: string;
  readonly floorLabel: string | null;
  readonly lastOccupiedDate: string | null;
  readonly gapDays: number;
  readonly estimatedDailyRateMinor: string;
  readonly revenueLossMinor: string;
  readonly currency?: string;
  readonly status: AdminAccountingSeatGapStatus;
}

export interface AdminAccountingSeatGapSummaryDomain {
  readonly totalGapSeats: number;
  readonly totalMatchingSeats?: number;
  readonly isTruncated?: boolean;
  readonly vacantSeats: number;
  readonly maintenanceSeats: number;
  readonly totalRevenueLossMinor: string;
  readonly currency: string;
  readonly totalsByCurrency?: readonly AdminAccountingSeatGapCurrencyTotal[];
  readonly rows: readonly AdminAccountingSeatGapRowDomain[];
}
