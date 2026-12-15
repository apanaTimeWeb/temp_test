// RESPONSIBILITY: Pure domain model for branch operating shifts (Rule 89).
// FLOW: AdminShiftsManagementCommandController | AdminShiftsManagementMapper | AdminShiftsManagementQueryController | AdminShiftsManagementReadRepository | +2 more -> admin-shifts-management.domain.ts

export interface AdminShiftsManagementDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string | null;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly monthlyFeeMinor: string;
  readonly currency: string;
  readonly capacity: number;
  readonly occupancy: number;
  readonly status: string;
  readonly createdAt: string;
}
