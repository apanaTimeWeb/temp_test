// RESPONSIBILITY: Pure mapper for admin_enquiries & admin_enquiry_follow_ups (Rule 89).
// FLOW: AdminMembersEnquiriesRepository -> AdminMembersEnquiriesMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type {
  AdminMembersEnquiryDomain,
  AdminMembersEnquiryFollowUpDomain,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';

export interface AdminEnquiryDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly name: string;
  readonly phone: string;
  readonly preferred_shift: string | null;
  readonly source: string | null;
  readonly handled_by: string | null;
  readonly status: string;
  readonly lost_reason: string | null;
  readonly notes: string | null;
  readonly enquiry_date: string | null;
  readonly converted_member_id: string | null;
  readonly latest_follow_up_date?: string | null;
  readonly created_at: Date | string;
}

export interface AdminEnquiryFollowUpDbRow {
  readonly id: string;
  readonly enquiry_id: string;
  readonly follow_up_date: string;
  readonly remark: string;
  readonly by_staff_name: string;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminMembersEnquiriesMapper {
  toDomain(row: AdminEnquiryDbRow, followUps?: AdminMembersEnquiryFollowUpDomain[]): AdminMembersEnquiryDomain {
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
      enquiryDate: row.enquiry_date,
      convertedMemberId: row.converted_member_id,
      ...(row.latest_follow_up_date ? { latestFollowUpDate: row.latest_follow_up_date } : {}),
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
      ...(followUps ? { followUps } : {}),
    };
  }

  toFollowUpDomain(row: AdminEnquiryFollowUpDbRow): AdminMembersEnquiryFollowUpDomain {
    return {
      id: row.id,
      enquiryId: row.enquiry_id,
      followUpDate: row.follow_up_date,
      remark: row.remark,
      byStaff: row.by_staff_name,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
