// RESPONSIBILITY: Pure mapper and date/LIKE helpers for admin_members (Rule 89).
// FLOW: repositories -> admin-members-directory.mapper.ts -> domain output

import { Injectable } from '@nestjs/common';

import { MEMBER_ISO_DATE_RE } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';

import type { AdminMembersDirectoryDomain } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';
import type { MemberSqlRow } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types.js';

export type AdminMemberDbRow = MemberSqlRow;

export function formatMemberDateOnly(val: Date | string | null | undefined): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return '';
    const isUtcMidnight = val.getUTCHours() === 0 && val.getUTCMinutes() === 0 && val.getUTCSeconds() === 0 && val.getUTCMilliseconds() === 0;
    const isLocalMidnight = val.getHours() === 0 && val.getMinutes() === 0 && val.getSeconds() === 0 && val.getMilliseconds() === 0;
    if (isUtcMidnight && !isLocalMidnight) {
      return `${String(val.getUTCFullYear()).padStart(4, '0')}-${String(val.getUTCMonth() + 1).padStart(2, '0')}-${String(val.getUTCDate()).padStart(2, '0')}`;
    }
    return `${String(val.getFullYear()).padStart(4, '0')}-${String(val.getMonth() + 1).padStart(2, '0')}-${String(val.getDate()).padStart(2, '0')}`;
  }
  const trimmed = String(val).trim();
  return trimmed ? trimmed.slice(0, 10) : '';
}

export function isValidMemberCalendarDate(raw: string): boolean {
  if (!MEMBER_ISO_DATE_RE.test(raw)) return false;
  const [y, m, d] = raw.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function escapeMemberLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

export function mapMemberRow(row: MemberSqlRow): AdminMembersDirectoryDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    ...(row.branch_name ? { branchName: row.branch_name } : {}),
    masterUserId: row.master_user_id,
    memberCode: row.member_code,
    name: row.name,
    email: row.email,
    phone: row.phone,
    planId: row.plan_id,
    ...(row.plan_name ? { planName: row.plan_name } : {}),
    shiftId: row.shift_id,
    ...(row.shift_name ? { shiftName: row.shift_name } : {}),
    seatId: row.seat_id,
    ...(row.seat_number ? { seatNumber: row.seat_number } : {}),
    lockerId: row.locker_id,
    ...(row.locker_number ? { lockerNumber: row.locker_number } : {}),
    enquiryId: row.enquiry_id,
    category: row.category,
    department: row.department,
    status: row.status,
    feeStatus: row.fee_status,
    joinDate: formatMemberDateOnly(row.join_date),
    expiryDate: formatMemberDateOnly(row.expiry_date),
    totalPaidMinor: String(row.total_paid_minor),
    dueFeeMinor: String(row.due_fee_minor),
    currency: row.currency,
    consecutiveAbsentDays: Number(row.consecutive_absent_days ?? 0),
    ...(row.photo_storage_key ? { photoUrl: `/api/v1/admin/members/${row.id}/photo` } : {}),
    ...(Array.isArray(row.documents) ? { documents: row.documents } : {}),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

@Injectable()
export class AdminMembersDirectoryMapper {
  toDomain(row: MemberSqlRow): AdminMembersDirectoryDomain {
    return mapMemberRow(row);
  }
}
