// RESPONSIBILITY: Pure domain model for physical branch seats (Rule 89).
export interface AdminSeatsManagementDomain {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly seatCode: string;
  readonly floorLabel: string;
  readonly seatType: string;
  readonly status: string;
  readonly lastMaintenanceDate: string | null;
  readonly createdAt: string;
}
