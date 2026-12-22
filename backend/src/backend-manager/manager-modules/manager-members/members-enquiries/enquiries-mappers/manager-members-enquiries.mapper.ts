// RESPONSIBILITY: Pure SQL-row to domain mapper for CRM enquiries and follow-ups (Rule 89).
// FLOW: repositories -> ManagerMembersEnquiriesMapper -> ManagerEnquiryDomain

import type {
  ManagerEnquiryDomain,
  ManagerEnquiryFollowUpDomain,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';
import type {
  ManagerEnquiryFollowUpSqlRow,
  ManagerEnquirySqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-types/manager-members-enquiries.types.js';

export class ManagerMembersEnquiriesMapper {
  static toFollowUpDomain(fu: ManagerEnquiryFollowUpSqlRow): ManagerEnquiryFollowUpDomain {
    return {
      id: fu.id,
      date: fu.follow_up_date,
      time: fu.time_label || '-',
      by: fu.by_staff_name ?? 'Manager',
      remark: fu.remark,
    };
  }

  static toDomain(row: ManagerEnquirySqlRow, followUps: ManagerEnquiryFollowUpDomain[]): ManagerEnquiryDomain {
    return {
      id: row.id,
      branchId: row.branch_id,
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
      createdAt: row.created_at,
      followUps,
    };
  }
}
