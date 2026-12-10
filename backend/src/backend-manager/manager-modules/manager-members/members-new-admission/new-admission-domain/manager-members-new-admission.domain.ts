// RESPONSIBILITY: Domain contracts for manager new member admission and admission options.
// FLOW: ManagerMembersNewAdmissionCommandController | ManagerMembersNewAdmissionQueryController | ManagerMembersNewAdmissionRepository | ManagerMembersNewAdmissionRepositoryBase | +1 more -> manager-members-new-admission.domain.ts

export interface ManagerNewAdmissionMemberDomain {
  id: string;
  smartId: string;
  name: string;
  phone: string;
  email: string | null;
  branchId: string;
  shiftId: string | null;
  seatId: string | null;
  lockerId: string | null;
  planId: string | null;
  status: string;
  feeStatus: string;
  joinDate: string;
  expiryDate: string | null;
  totalPaidMinor: number;
  dueFeeMinor: number;
  currency: string;
}

export interface ManagerNewAdmissionOptionsDomain {
  plans: Array<{ id: string; name: string; priceMinor: number; durationDays: number }>;
  shifts: Array<{ id: string; name: string; startTime: string; endTime: string; capacity: number }>;
  availableSeats: Array<{ id: string; seatCode: string; zoneLabel: string | null; shiftId: string | null }>;
  availableLockers: Array<{ id: string; lockerCode: string; keyNumber: string | null }>;
}
