// RESPONSIBILITY: Domain contracts for manager security deposits.
// FLOW: ManagerFinanceSecurityDepositsCommandController | ManagerFinanceSecurityDepositsQueryController | ManagerFinanceSecurityDepositsRepository | ManagerFinanceSecurityDepositsService -> manager-finance-security-deposits.domain.ts

export interface ManagerFinanceSecurityDepositDomain {
  id: string;
  branchId: string;
  memberId: string;
  smartId: string;
  studentName: string;
  depositAmountMinor: number;
  deductionAmountMinor: number;
  refundableMinor: number;
  currency: string;
  collectedBy: string | null;
  deductionReason: string | null;
  collectedDate: string | null;
  refundedDate: string | null;
  seatCode: string | null;
  status: string;
  lostKeyFeeMinor?: number | null;
}
