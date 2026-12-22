import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';

export const MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS = {
  empty: [] as ManagerFinanceSecurityDepositsSampleDeposit[],
  populated: [
    {
      id: 1,
      studentName: 'Aarav Sharma',
      smartId: 'LIB-1001',
      depositAmount: 2000,
      collectedBy: 'Manager',
      collectedDate: '2026-01-10',
      deductionAmount: 0,
      status: 'held',
    },
  ] satisfies ManagerFinanceSecurityDepositsSampleDeposit[],
  backendDomainRows: [
    {
      id: '201',
      branchId: 'br-1',
      memberId: 'mem-1',
      smartId: 'LIB-1010',
      studentName: 'Rohan Gupta',
      depositAmountMinor: 300000,
      deductionAmountMinor: 50000,
      refundableMinor: 250000,
      currency: 'INR',
      deductionReason: 'Locker key replacement',
      collectedDate: '2026-02-01',
      refundedDate: null,
      seatCode: 'B-04',
      status: 'HELD',
    },
  ],
} as const;
