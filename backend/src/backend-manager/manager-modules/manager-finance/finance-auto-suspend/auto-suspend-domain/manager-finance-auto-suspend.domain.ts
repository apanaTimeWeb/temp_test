// RESPONSIBILITY: Domain contracts for manager finance auto-suspend queue and actions.
export interface ManagerFinanceAutoSuspendItemDomain {
  id: string;
  branchId: string;
  smartId: string;
  studentName: string;
  phone: string;
  seatCode: string | null;
  status: string;
  feeStatus: string;
  dueFeeMinor: number;
  consecutiveAbsentDays: number;
  expiryDate: string | null;
  reason: string;
}
