// RESPONSIBILITY: Domain contracts for manager alumni records matching MembersAlumniRowSchema.
export interface ManagerMembersAlumniDomain {
  id: string;
  branchId: string;
  memberId: string;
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
