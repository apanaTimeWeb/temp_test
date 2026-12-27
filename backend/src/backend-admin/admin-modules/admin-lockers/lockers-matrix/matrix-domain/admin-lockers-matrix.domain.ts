// RESPONSIBILITY: Pure domain models for lockers matrix, bulk result, and policy (Rule 89).
// FLOW: controllers | mappers | repositories | services -> admin-lockers-matrix.domain.ts

export interface AdminLockersMatrixDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string;
  readonly lockerCode: string;
  readonly status: string;
  readonly allottedByStaffId: string | null;
  readonly allottedByManager: string | null;
  readonly allottedMemberId: string | null;
  readonly studentName?: string | null;
  readonly smartId?: string | null;
  readonly studentPhone?: string | null;
  readonly allottedDate: string | null;
  readonly expiryDate: string | null;
  readonly keyNumber?: string | null;
  readonly seatNumber?: string | null;
  readonly lostKeyReported?: boolean;
  readonly lostKeyFineMinor?: string;
}

export interface AdminLockersBulkResultDomain {
  readonly created: AdminLockersMatrixDomain[];
  readonly skippedCodes: string[];
  readonly totalCreated: number;
}

export interface AdminLockersBulkDeleteResultDomain {
  readonly deletedIds: string[];
  readonly deletedCodes: string[];
  readonly skippedCodes: string[];
  readonly totalDeleted: number;
}

export interface AdminLockerPolicyDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly monthlyRentMinor: string;
  readonly securityDepositMinor: string;
  readonly lostKeyFeeMinor: string;
  readonly lateFeePerDayMinor: string;
  readonly currency: string;
  readonly updatedAt: string;
}
