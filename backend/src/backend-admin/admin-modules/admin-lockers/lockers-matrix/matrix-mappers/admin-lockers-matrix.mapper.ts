// RESPONSIBILITY: Pure mapper and date/LIKE helpers for admin_lockers and policies (Rule 89).
// FLOW: repositories -> admin-lockers-matrix.mapper.ts -> domain output

import { Injectable } from '@nestjs/common';

import { LOCKER_ISO_DATE_RE } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';

import type {
  AdminLockerPolicyDomain,
  AdminLockersMatrixDomain,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';
import type {
  LockerPolicySqlRow,
  LockerSqlRow,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-types/admin-lockers-matrix.types.js';

export type AdminLockerDbRow = LockerSqlRow;
export type AdminLockerPolicyDbRow = LockerPolicySqlRow;

export function formatLockerDateOnly(val: Date | string | null | undefined): string | null {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    return `${String(val.getFullYear()).padStart(4, '0')}-${String(val.getMonth() + 1).padStart(2, '0')}-${String(val.getDate()).padStart(2, '0')}`;
  }
  const trimmed = String(val).trim();
  return trimmed ? trimmed.slice(0, 10) : null;
}

export function isValidLockerCalendarDate(raw: string): boolean {
  if (!LOCKER_ISO_DATE_RE.test(raw)) return false;
  const [y, m, d] = raw.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function escapeLockerLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

export function mapLockerRow(row: LockerSqlRow): AdminLockersMatrixDomain {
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
    allottedDate: formatLockerDateOnly(row.allotted_date),
    expiryDate: formatLockerDateOnly(row.expiry_date),
    ...(row.key_number !== undefined ? { keyNumber: row.key_number } : {}),
    ...(row.seat_number !== undefined ? { seatNumber: row.seat_number } : {}),
    ...(row.lost_key_reported !== undefined && row.lost_key_reported !== null ? { lostKeyReported: Boolean(row.lost_key_reported) } : {}),
    ...(row.lost_key_fine_minor !== undefined && row.lost_key_fine_minor !== null ? { lostKeyFineMinor: String(row.lost_key_fine_minor) } : {}),
  };
}

export function mapLockerPolicyRow(row: LockerPolicySqlRow): AdminLockerPolicyDomain {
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

@Injectable()
export class AdminLockersMatrixMapper {
  toDomain(row: LockerSqlRow): AdminLockersMatrixDomain {
    return mapLockerRow(row);
  }
  toPolicyDomain(row: LockerPolicySqlRow): AdminLockerPolicyDomain {
    return mapLockerPolicyRow(row);
  }
}
