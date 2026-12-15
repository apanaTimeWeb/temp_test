// RESPONSIBILITY: Pure domain models for enquiries and follow-ups (Rule 89).
// FLOW: AdminMembersEnquiriesCommandController | AdminMembersEnquiriesMapper | AdminMembersEnquiriesQueryController | AdminMembersEnquiriesRepository | +1 more -> admin-members-enquiries.domain.ts

export interface AdminMembersEnquiryFollowUpDomain {
  readonly id: string;
  readonly enquiryId: string;
  readonly followUpDate: string;
  readonly remark: string;
  readonly byStaff: string;
  readonly createdAt: string;
}

export interface AdminMembersEnquiryDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string | null;
  readonly name: string;
  readonly phone: string;
  readonly preferredShift: string | null;
  readonly source: string | null;
  readonly handledBy: string | null;
  readonly status: string;
  readonly lostReason: string | null;
  readonly notes: string | null;
  readonly enquiryDate: string | null;
  readonly convertedMemberId: string | null;
  readonly latestFollowUpDate?: string | null;
  readonly createdAt: string;
  readonly followUps?: AdminMembersEnquiryFollowUpDomain[];
}
