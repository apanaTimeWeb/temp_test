// RESPONSIBILITY: Domain contracts for manager alumni records matching MembersAlumniRowSchema.
// FLOW: ManagerMembersAlumniCommandController | ManagerMembersAlumniQueryController | ManagerMembersAlumniRepository | ManagerMembersAlumniService -> manager-members-alumni.domain.ts

export interface ManagerMembersAlumniDomain {
  id: string;
  branchId: string;
  memberId: string;
  memberCode?: string;
  name: string;
  phone: string;
  leftDate: string;
  duration: string;
  exam: string;
  currentStatus: string;
  designation?: string;
  testimonial?: string;
  depositSettlementStatus: string;
  depositAmountMinor: number;
  currency: string;
}
