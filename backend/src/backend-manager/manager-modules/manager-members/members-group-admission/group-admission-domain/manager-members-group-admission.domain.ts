// RESPONSIBILITY: Domain contracts for manager group admission batches and enrolled members.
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
  currency: string;
  status: string;
  members?: ManagerGroupAdmissionMemberSummary[];
}
