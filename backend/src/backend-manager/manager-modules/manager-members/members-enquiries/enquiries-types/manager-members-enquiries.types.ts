// RESPONSIBILITY: Internal TypeScript contracts for enquiries actor scope, filters, SQL rows, and writes.
// FLOW: controllers | services | repositories | mappers -> manager-members-enquiries.types.ts

import type { ManagerEnquiryStatusValue } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';

export interface ManagerEnquiryActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerEnquiryListFilters {
  readonly branchId?: string;
  readonly status?: ManagerEnquiryStatusValue;
  readonly search?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerEnquirySqlRow {
  readonly id: string;
  readonly branch_id: string;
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
  readonly created_at: string;
}

export interface ManagerEnquiryFollowUpSqlRow {
  readonly id: string;
  readonly enquiry_id: string;
  readonly follow_up_date: string;
  readonly time_label: string;
  readonly by_staff_name: string | null;
  readonly remark: string;
}

export interface ManagerEnquiryCreateInput {
  readonly branchId?: string;
  readonly name: string;
  readonly phone: string;
  readonly preferredShift: string | null;
  readonly source: string;
  readonly handledBy: string;
  readonly notes: string | null;
  readonly businessDate: string;
}

export interface ManagerEnquiryFollowUpInput {
  readonly date: string;
  readonly remark: string;
  readonly byStaffName: string;
}

export interface ManagerEnquiryStatusInput {
  readonly status: ManagerEnquiryStatusValue;
  readonly reason: string | null;
}
