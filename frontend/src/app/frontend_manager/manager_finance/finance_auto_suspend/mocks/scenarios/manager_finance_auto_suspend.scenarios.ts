import type { ManagerFinanceAutoSuspendSuspendedStudent } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';

export const MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS = {
  empty: [] as ManagerFinanceAutoSuspendSuspendedStudent[],
  populated: [
    {
      id: 1,
      studentId: 101,
      studentName: 'Aarav Sharma',
      smartId: 'LIB-1001',
      seat: 'A-12',
      shift: 'Morning',
      daysOverdue: 8,
      suspendedSince: '2026-04-08',
      phone: '9876500001',
    },
  ] satisfies ManagerFinanceAutoSuspendSuspendedStudent[],
  backendDomainRows: [
    {
      id: '301',
      branchId: 'br-1',
      smartId: 'LIB-1020',
      studentName: 'Rohan Gupta',
      phone: '9876500020',
      seatCode: 'C-09',
      status: 'SUSPENDED',
      feeStatus: 'OVERDUE',
      dueFeeMinor: 1500,
      consecutiveAbsentDays: 10,
      expiryDate: '2026-04-05',
      reason: 'Overdue beyond grace period',
    },
  ],
} as const;
