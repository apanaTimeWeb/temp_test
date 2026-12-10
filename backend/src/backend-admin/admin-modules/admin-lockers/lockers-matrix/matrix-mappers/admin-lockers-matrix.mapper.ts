// RESPONSIBILITY: Pure mapper for admin_lockers (Rule 89).
// FLOW: AdminLockersMatrixRepository -> AdminLockersMatrixMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminLockersMatrixDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';

export interface AdminLockerDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly locker_code: string;
  readonly status: string;
  readonly allotted_by_staff_id: string | null;
  readonly allotted_by_manager: string | null;
  readonly allotted_member_id: string | null;
  readonly allotted_date: string | null;
  readonly expiry_date: string | null;
}

@Injectable()
export class AdminLockersMatrixMapper {
  toDomain(row: AdminLockerDbRow): AdminLockersMatrixDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      lockerCode: row.locker_code,
      status: row.status,
      allottedByStaffId: row.allotted_by_staff_id,
      allottedByManager: row.allotted_by_manager,
      allottedMemberId: row.allotted_member_id,
      allottedDate: row.allotted_date,
      expiryDate: row.expiry_date,
    };
  }
}
