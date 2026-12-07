// RESPONSIBILITY: Pure domain model for shift capacity vs enrollment gap analytics (Rule 89).
export interface AdminShiftsGapItemDomain {
  readonly shiftId: string;
  readonly branchId: string;
  readonly shiftName: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly capacity: number;
  readonly occupiedSeats: number;
  readonly vacantSeats: number;
  readonly occupancyPercent: number;
}
