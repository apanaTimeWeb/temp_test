// RESPONSIBILITY: Pure domain models for seat gap and revenue loss reporting.
// FLOW: AdminAccountingSeatGapReportQueryController | AdminAccountingSeatGapReportRepository | AdminAccountingSeatGapReportService -> admin-accounting-seat-gap-report.domain.ts

export type AdminAccountingSeatGapStatus = 'vacant' | 'maintenance';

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
  readonly status: AdminAccountingSeatGapStatus;
}

export interface AdminAccountingSeatGapSummaryDomain {
  readonly totalGapSeats: number;
  readonly vacantSeats: number;
  readonly maintenanceSeats: number;
  readonly totalRevenueLossMinor: string;
  readonly currency: string;
  readonly rows: readonly AdminAccountingSeatGapRowDomain[];
}
