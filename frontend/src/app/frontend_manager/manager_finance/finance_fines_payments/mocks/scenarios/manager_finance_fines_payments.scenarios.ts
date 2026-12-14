export const MANAGER_FINANCE_FINES_PAYMENTS_SCENARIOS = {
  empty: {
    pendingFines: [],
    paymentHistory: [],
    receipts: [],
  },
  populated: {
    pendingFines: [
      {
        id: 'fine-1',
        member: 'Aarav Sharma',
        type: 'Overdue Book',
        amount: 150,
        status: 'Pending',
        date: '2026-04-12',
      },
    ],
    paymentHistory: [
      {
        id: 'hist-1',
        receipt: 'RCP-901',
        member: 'Priya Verma',
        type: 'Late Fee',
        amount: 200,
        mode: 'UPI',
        date: '2026-04-11',
        collectedBy: 'Manager',
      },
    ],
    receipts: [
      {
        id: 'rcp-1',
        receiptNumber: 'RCP-901',
        txnId: 'TXN-1001',
        member: 'Priya Verma',
        phone: '9876500002',
        plan: 'Basic',
        amount: 200,
        mode: 'UPI',
        date: '2026-04-11',
        collectedBy: 'Manager',
      },
    ],
  },
  backendDomainArray: [
    {
      id: 'fine-2',
      branchId: 'br-1',
      memberId: 'mem-2',
      smartId: 'LIB-1002',
      studentName: 'Rohan Gupta',
      paymentId: null,
      fineType: 'Damage Charge',
      amountMinor: 500,
      waivedMinor: 100,
      currency: 'INR',
      daysOverdue: 4,
      dueDate: '2026-04-15',
      waiveReason: null,
      status: 'PENDING',
      paidAt: null,
    },
  ],
} as const;
