// RESPONSIBILITY: Pure mapper for admin_lockers (Rule 89).
// FLOW: AdminLockersMatrixRepository -> AdminLockersMatrixMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type {
  AdminLockerPolicyDomain,
  AdminLockersMatrixDomain,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';

export interface AdminLockerDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly locker_code: string;
  readonly status: string;
  readonly allotted_by_staff_id: string | null;
  readonly allotted_by_manager: string | null;
  readonly allotted_member_id: string | null;
  readonly student_name?: string | null;
  readonly smart_id?: string | null;
  readonly student_phone?: string | null;
  readonly allotted_date: string | null;
  readonly expiry_date: string | null;
  readonly key_number?: string | null;
  readonly seat_number?: string | null;
  readonly lost_key_reported?: boolean | null;
  readonly lost_key_fine_minor?: string | null;
}

export interface AdminLockerPolicyDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string | null;
  readonly monthly_rent_minor: string;
  readonly security_deposit_minor: string;
  readonly lost_key_fee_minor: string;
  readonly late_fee_per_day_minor: string;
  readonly currency: string;
  readonly updated_at: Date | string;
}

@Injectable()
export class AdminLockersMatrixMapper {
  toDomain(row: AdminLockerDbRow): AdminLockersMatrixDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      ...(row.branch_name ? { branchName: row.branch_name } : {}),
      lockerCode: row.locker_code,
      status: row.status,
      allottedByStaffId: row.allotted_by_staff_id,
      allottedByManager: row.allotted_by_manager,
      allottedMemberId: row.allotted_member_id,
      ...(row.student_name !== undefined ? { studentName: row.student_name } : {}),
      ...(row.smart_id !== undefined ? { smartId: row.smart_id } : {}),
      ...(row.student_phone !== undefined ? { studentPhone: row.student_phone } : {}),
      allottedDate: row.allotted_date,
      expiryDate: row.expiry_date,
      ...(row.key_number !== undefined ? { keyNumber: row.key_number } : {}),
      ...(row.seat_number !== undefined ? { seatNumber: row.seat_number } : {}),
      ...(row.lost_key_reported !== undefined && row.lost_key_reported !== null
        ? { lostKeyReported: Boolean(row.lost_key_reported) }
        : {}),
      ...(row.lost_key_fine_minor !== undefined && row.lost_key_fine_minor !== null
        ? { lostKeyFineMinor: String(row.lost_key_fine_minor) }
        : {}),
    };
  }

  toPolicyDomain(row: AdminLockerPolicyDbRow): AdminLockerPolicyDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      monthlyRentMinor: String(row.monthly_rent_minor),
      securityDepositMinor: String(row.security_deposit_minor),
      lostKeyFeeMinor: String(row.lost_key_fee_minor),
      lateFeePerDayMinor: String(row.late_fee_per_day_minor),
      currency: row.currency,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }
}
