// RESPONSIBILITY: Pure domain model for branch operating shifts (Rule 89).
export interface AdminShiftsManagementDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly monthlyFeeMinor: string;
  readonly currency: string;
  readonly capacity: number;
  readonly status: string;
  readonly createdAt: string;
}
