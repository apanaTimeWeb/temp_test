// RESPONSIBILITY: Pure domain model for physical branch seats (Rule 89).
// FLOW: AdminSeatsManagementCommandController | AdminSeatsManagementMapper | AdminSeatsManagementQueryController | AdminSeatsManagementReadRepository | +2 more -> admin-seats-management.domain.ts

export interface AdminSeatsManagementDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string | null;
  readonly seatCode: string;
  readonly zoneLabel: string | null;
  readonly shiftId: string | null;
  readonly status: string;
  readonly assignedTo?: string | null;
  readonly maintenanceNote: string | null;
  readonly lastMaintenanceDate: string | null;
  readonly createdAt: string;
}
