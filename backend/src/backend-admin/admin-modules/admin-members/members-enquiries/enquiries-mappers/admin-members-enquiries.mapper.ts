// RESPONSIBILITY: Pure mapper, local-getter date formatter, calendar date validator, and LIKE escaper for enquiries.
// FLOW: AdminMembersEnquiriesRepository -> admin-members-enquiries.mapper.ts -> domain output

import { Injectable } from '@nestjs/common';

import { ENQUIRY_ISO_DATE_RE } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';

import type {
  AdminMembersEnquiryDomain,
  AdminMembersEnquiryFollowUpDomain,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';
import type {
  AdminEnquiryDbRow,
  AdminEnquiryFollowUpDbRow,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-types/admin-members-enquiries.types.js';

export type { AdminEnquiryDbRow, AdminEnquiryFollowUpDbRow };

/** Formats a PostgreSQL DATE value (Date or ISO string) without UTC shift. */
export function formatEnquiryDateOnly(val: Date | string | null | undefined): string {
  if (!val) return '';
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

/** Validates strict YYYY-MM-DD calendar date (rejects e.g. 2026-02-29). */
export function isValidEnquiryCalendarDate(val: string): boolean {
  if (!ENQUIRY_ISO_DATE_RE.test(val)) return false;
  const [y, m, d] = val.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Escapes SQL LIKE wildcards (%, _, \) for ESCAPE '\' predicates. */
export function escapeEnquiryLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

export function mapEnquiryRow(row: AdminEnquiryDbRow, followUps?: AdminMembersEnquiryFollowUpDomain[]): AdminMembersEnquiryDomain {
  const latestFu = row.latest_follow_up_date ? formatEnquiryDateOnly(row.latest_follow_up_date) : null;
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    ...(row.branch_name ? { branchName: row.branch_name } : {}),
    name: row.name,
    phone: row.phone,
    preferredShift: row.preferred_shift,
    source: row.source,
    handledBy: row.handled_by,
    status: row.status,
    lostReason: row.lost_reason,
    notes: row.notes,
    enquiryDate: row.enquiry_date ? formatEnquiryDateOnly(row.enquiry_date) : null,
    convertedMemberId: row.converted_member_id,
    ...(latestFu ? { latestFollowUpDate: latestFu } : {}),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    ...(followUps ? { followUps } : {}),
  };
}

export function mapFollowUpRow(row: AdminEnquiryFollowUpDbRow): AdminMembersEnquiryFollowUpDomain {
  return {
    id: row.id,
    enquiryId: row.enquiry_id,
    followUpDate: formatEnquiryDateOnly(row.follow_up_date),
    remark: row.remark,
    byStaff: row.by_staff_name,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

@Injectable()
export class AdminMembersEnquiriesMapper {
  /** Maps an enquiry SQL row and optional follow-ups to the domain model. */
  toDomain(row: AdminEnquiryDbRow, followUps?: AdminMembersEnquiryFollowUpDomain[]): AdminMembersEnquiryDomain {
    return mapEnquiryRow(row, followUps);
  }
  /** Maps a follow-up SQL row to the domain model. */
  toFollowUpDomain(row: AdminEnquiryFollowUpDbRow): AdminMembersEnquiryFollowUpDomain {
    return mapFollowUpRow(row);
  }
}
