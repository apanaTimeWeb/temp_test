// RESPONSIBILITY: Pure domain model for physical branch seats (Rule 89).
export interface AdminSeatsManagementDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly seatCode: string;
  readonly zoneLabel: string | null;
  readonly shiftId: string | null;
  readonly status: string;
  readonly maintenanceNote: string | null;
  readonly lastMaintenanceDate: string | null;
  readonly createdAt: string;
}
