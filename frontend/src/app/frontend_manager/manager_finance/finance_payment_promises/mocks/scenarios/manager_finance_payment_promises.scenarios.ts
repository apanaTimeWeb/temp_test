import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';

export const MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS = {
  empty: [] as ManagerFinancePaymentPromisesPaymentPromiseSample[],
  populated: [
    {
      id: '1',
      studentName: 'Aarav Sharma',
      smartId: 'LIB-1001',
      phone: '9876500001',
      promisedAmount: 1500,
      expectedDate: '2026-04-20',
      daysUntilDue: 3,
      timesChanged: 0,
      status: 'pending',
      remarks: 'Will pay via UPI',
    },
  ] satisfies ManagerFinancePaymentPromisesPaymentPromiseSample[],
  backendDomainRows: [
    {
      id: '101',
      branchId: 'br-1',
      memberId: 'mem-1',
      smartId: 'LIB-1005',
      studentName: 'Rohan Gupta',
      phone: '9876500005',
      promisedAmountMinor: 2500,
      currency: 'INR',
      expectedDate: '2026-04-22',
      timesChanged: 1,
      status: 'PENDING',
      fulfilledDate: null,
      notes: 'Requested extension',
    },
  ],
} as const;
