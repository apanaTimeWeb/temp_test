// RESPONSIBILITY: Pure mapper for admin_blacklist_entries (Rule 89).
// FLOW: AdminMembersBlacklistRepository -> AdminMembersBlacklistMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';

export interface AdminBlacklistDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly member_id: string | null;
  readonly branch_id: string | null;
  readonly branch_name?: string | null;
  readonly student_name: string;
  readonly phone: string;
  readonly reason: string;
  readonly category: string;
  readonly ban_scope: string;
  readonly ban_duration: string;
  readonly blacklisted_by: string;
  readonly blacklisted_on: string | null;
  readonly previous_seat: string | null;
  readonly status: string;
  readonly ban_valid_until: string | null;
  readonly incident_date: string | null;
  readonly incident_location: string | null;
  readonly fir_ref_no: string | null;
  readonly revoked_seat: boolean;
  readonly revoked_locker: boolean;
  readonly blocked_biometric: boolean;
  readonly confiscated_deposit: boolean;
  readonly incident_notes: string | null;
  readonly pardon_reason?: string | null;
  readonly pardon_date?: string | null;
  readonly pardoned_by?: string | null;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminMembersBlacklistMapper {
  toDomain(row: AdminBlacklistDbRow): AdminMembersBlacklistDomain {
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
      blacklistedOn: row.blacklisted_on,
      previousSeat: row.previous_seat,
      status: row.status,
      banValidUntil: row.ban_valid_until,
      incidentDate: row.incident_date,
      incidentLocation: row.incident_location,
      firRefNo: row.fir_ref_no,
      revokedSeat: Boolean(row.revoked_seat),
      revokedLocker: Boolean(row.revoked_locker),
      blockedBiometric: Boolean(row.blocked_biometric),
      confiscatedDeposit: Boolean(row.confiscated_deposit),
      incidentNotes: row.incident_notes,
      pardonReason: row.pardon_reason ?? null,
      pardonDate: row.pardon_date ?? null,
      pardonedBy: row.pardoned_by ?? null,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
