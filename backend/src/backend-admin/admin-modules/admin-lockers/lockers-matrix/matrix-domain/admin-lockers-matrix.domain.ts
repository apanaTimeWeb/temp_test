// RESPONSIBILITY: Pure domain model for lockers matrix (Rule 89).
export interface AdminLockersMatrixDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly lockerCode: string;
  readonly status: string;
  readonly allottedByStaffId: string | null;
  readonly allottedByManager: string | null;
  readonly allottedMemberId: string | null;
  readonly allottedDate: string | null;
  readonly expiryDate: string | null;
}
