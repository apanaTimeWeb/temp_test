// RESPONSIBILITY: Pure domain model for shift capacity vs enrollment gap analytics (Rule 89).
// FLOW: AdminShiftsGapQueryController | AdminShiftsGapReadRepository | AdminShiftsGapService -> admin-shifts-gap.domain.ts

export interface AdminShiftsGapItemDomain {
  readonly shiftId: string;
  readonly branchId: string;
  readonly branchName?: string | null;
  readonly shiftName: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly capacity: number;
  readonly occupiedSeats: number;
  readonly vacantSeats: number;
  readonly overbookedSeats?: number;
  readonly occupancyPercent: number;
  readonly rawOccupancyPercent?: number;
  readonly monthlyPriceMinor?: string;
  readonly currency?: string;
}
