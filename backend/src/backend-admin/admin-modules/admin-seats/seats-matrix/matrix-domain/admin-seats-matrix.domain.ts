// RESPONSIBILITY: Pure domain model for seat occupancy matrix (Rule 89).
export interface AdminSeatsMatrixCellDomain {
  readonly id: string;
  readonly seatCode: string;
  readonly floorLabel: string;
  readonly seatType: string;
  readonly branchId: string;
  readonly hardwareStatus: string;
  readonly occupancyStatus: 'free' | 'occupied' | 'expiring' | 'maintenance';
  readonly studentName: string | null;
  readonly memberCode: string | null;
  readonly shiftName: string | null;
  readonly expiryDate: string | null;
}
