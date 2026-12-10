// RESPONSIBILITY: Pure domain model for seat occupancy matrix (Rule 89).
// FLOW: AdminSeatsMatrixCommandController | AdminSeatsMatrixQueryController | AdminSeatsMatrixRepository | AdminSeatsMatrixService -> admin-seats-matrix.domain.ts

export interface AdminSeatsMatrixCellDomain {
  readonly id: string;
  readonly seatCode: string;
  readonly zoneLabel: string | null;
  readonly shiftId: string | null;
  readonly branchId: string;
  readonly hardwareStatus: string;
  readonly occupancyStatus: 'free' | 'occupied' | 'expiring' | 'maintenance';
  readonly studentName: string | null;
  readonly memberCode: string | null;
  readonly shiftName: string | null;
  readonly expiryDate: string | null;
}
