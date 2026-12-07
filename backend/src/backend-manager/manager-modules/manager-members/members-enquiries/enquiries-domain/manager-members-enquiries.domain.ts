// RESPONSIBILITY: Domain contracts for manager CRM enquiries and follow-ups.
export interface ManagerEnquiryFollowUpDomain {
  id: string;
  date: string;
  by: string;
  remark: string;
}

export interface ManagerEnquiryDomain {
  id: string;
  branchId: string;
  name: string;
  phone: string;
  preferredShift: string | null;
  source: string | null;
  handledBy: string | null;
  status: string;
  lostReason: string | null;
  notes: string | null;
  enquiryDate: string | null;
  convertedMemberId: string | null;
  createdAt: string;
  followUps: ManagerEnquiryFollowUpDomain[];
}
