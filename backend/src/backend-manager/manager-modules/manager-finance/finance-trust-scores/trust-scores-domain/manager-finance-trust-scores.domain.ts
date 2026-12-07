// RESPONSIBILITY: Domain contracts for manager member trust scores.
export interface ManagerFinanceTrustScoreDomain {
  id: string;
  branchId: string;
  memberId: string;
  smartId: string;
  studentName: string;
  phone: string;
  trustScore: number;
  totalPromises: number;
  timesChanged: number;
  fulfilledCount: number;
  badge: string;
}
