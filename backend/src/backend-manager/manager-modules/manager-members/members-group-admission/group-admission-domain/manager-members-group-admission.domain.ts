// RESPONSIBILITY: Domain contracts for manager group admission batches and enrolled members.
// FLOW: ManagerMembersGroupAdmissionCommandController | ManagerMembersGroupAdmissionQueryController | ManagerMembersGroupAdmissionRepository | ManagerMembersGroupAdmissionRepositoryBase | +2 more -> manager-members-group-admission.domain.ts

export interface ManagerGroupAdmissionMemberSummary {
  id: string;
  smartId: string;
  name: string;
  phone: string;
  seatId: string | null;
  shiftId: string | null;
  status: string;
}

export interface ManagerGroupAdmissionDomain {
  id: string;
  branchId: string;
  groupName: string;
  organizationName: string | null;
  coordinatorName: string;
  coordinatorPhone: string;
  planId: string;
  memberCount: number;
  discountMinor: number;
  totalFeeMinor: number;
  dueMinor?: number;
  currency: string;
  status: string;
  shiftName?: string | null;
  createdAt?: string;
  members?: ManagerGroupAdmissionMemberSummary[];
}
