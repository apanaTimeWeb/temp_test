// RESPONSIBILITY: Pure mapper and date/LIKE helpers for admin_blacklist_entries (Rule 89).
// FLOW: repositories -> admin-members-blacklist.mapper.ts -> domain output

import { Injectable } from '@nestjs/common';

import { BLACKLIST_ISO_DATE_RE } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-constants/admin-members-blacklist.constants.js';

import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';
import type { BlacklistSqlRow } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-types/admin-members-blacklist.types.js';

export type AdminBlacklistDbRow = BlacklistSqlRow;

export function formatBlacklistDateOnly(val: Date | string | null | undefined): string | null {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    return `${String(val.getFullYear()).padStart(4, '0')}-${String(val.getMonth() + 1).padStart(2, '0')}-${String(val.getDate()).padStart(2, '0')}`;
  }
  const trimmed = String(val).trim();
  return trimmed ? trimmed.slice(0, 10) : null;
}

export function isValidBlacklistCalendarDate(raw: string): boolean {
  if (!BLACKLIST_ISO_DATE_RE.test(raw)) return false;
  const [y, m, d] = raw.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function escapeBlacklistLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

export function mapBlacklistRow(row: BlacklistSqlRow): AdminMembersBlacklistDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    memberId: row.member_id,
    branchId: row.branch_id,
    ...(row.branch_name ? { branchName: row.branch_name } : {}),
    studentName: row.student_name,
    phone: row.phone,
    reason: row.reason,
    category: row.category,
    banScope: row.ban_scope,
    banDuration: row.ban_duration,
    blacklistedBy: row.blacklisted_by,
    blacklistedOn: formatBlacklistDateOnly(row.blacklisted_on),
    previousSeat: row.previous_seat,
    status: row.status,
    banValidUntil: formatBlacklistDateOnly(row.ban_valid_until),
    incidentDate: formatBlacklistDateOnly(row.incident_date),
    incidentLocation: row.incident_location,
    firRefNo: row.fir_ref_no,
    revokedSeat: Boolean(row.revoked_seat),
    revokedLocker: Boolean(row.revoked_locker),
    blockedBiometric: Boolean(row.blocked_biometric),
    confiscatedDeposit: Boolean(row.confiscated_deposit),
    incidentNotes: row.incident_notes,
    pardonReason: row.pardon_reason ?? null,
    pardonDate: formatBlacklistDateOnly(row.pardon_date),
    pardonedBy: row.pardoned_by ?? null,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

@Injectable()
export class AdminMembersBlacklistMapper {
  toDomain(row: BlacklistSqlRow): AdminMembersBlacklistDomain {
    return mapBlacklistRow(row);
  }
}
