// RESPONSIBILITY: Pure domain model for seat occupancy matrix (Rule 89).
// FLOW: AdminSeatsMatrixCommandController | AdminSeatsMatrixQueryController | AdminSeatsMatrixRepository | AdminSeatsMatrixService -> admin-seats-matrix.domain.ts

export interface AdminSeatsMatrixCellDomain {
  readonly id: string;
  readonly seatCode: string;
  readonly zoneLabel: string | null;
  readonly shiftId: string | null;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly hardwareStatus: string;
  readonly occupancyStatus: 'free' | 'occupied' | 'expiring' | 'expired' | 'maintenance';
  readonly studentName: string | null;
  readonly memberCode: string | null;
  readonly phone: string | null;
  readonly shiftName: string | null;
  readonly planName: string | null;
  readonly lockerCode: string | null;
  readonly validFrom: string | null;
  readonly expiryDate: string | null;
  readonly shiftAllocations?: Readonly<Record<string, {
    readonly studentName: string | null;
    readonly memberCode: string | null;
    readonly phone: string | null;
    readonly shiftId: string | null;
    readonly shiftName: string | null;
    readonly planName: string | null;
    readonly lockerCode: string | null;
    readonly validFrom: string | null;
    readonly expiryDate: string | null;
    readonly occupancyStatus: 'occupied' | 'expiring' | 'expired';
  }>>;
}

export interface AdminSeatsMatrixOptionsDomain {
  readonly shifts: ReadonlyArray<{ id: string; name: string; startTime: string; endTime: string }>;
  readonly plans: ReadonlyArray<{
    id: string;
    name: string;
    durationDays: number;
    comparePriceMinor?: string | null;
    applicableShiftIds?: string[];
    shiftSelectionMode?: string;
  }>;
  readonly lockers: ReadonlyArray<{ id: string; lockerCode: string }>;
}

export interface AdminSeatsMatrixBulkDeleteResultDomain {
  readonly deletedIds: string[];
  readonly deletedCodes: string[];
  readonly skippedCodes: string[];
  readonly totalDeleted: number;
}
