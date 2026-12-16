// RESPONSIBILITY: Domain contracts for manager member trust scores.
// FLOW: ManagerFinanceTrustScoresQueryController | ManagerFinanceTrustScoresRepository | ManagerFinanceTrustScoresService -> manager-finance-trust-scores.domain.ts

export interface ManagerFinanceTrustScoreDomain {
  id: string;
  branchId: string;
  memberId: string;
  smartId: string;
  studentName: string;
  phone: string;
  shift: string;
  trustScore: number;
  totalPromises: number;
  timesChanged: number;
  fulfilledCount: number;
  badge: string;
}
