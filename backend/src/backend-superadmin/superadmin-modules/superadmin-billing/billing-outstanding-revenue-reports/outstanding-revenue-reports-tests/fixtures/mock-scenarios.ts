// RESPONSIBILITY: Superadmin module artifact for mock-scenarios.ts.
import type { OutstandingRevenueBucketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

export const OUTSTANDING_REVENUE_MOCK_SCENARIOS: readonly OutstandingRevenueBucketRecord[] = [
  {
    libraryId: '20000000-0000-4000-8000-000000000002',
    tenant: 'Nalanda Study Hub',
    invoiceId: 'INV-2026-0002',
    dueDate: '2026-06-10',
    daysOverdue: 5,
    agingBucket: '0-7d',
    outstandingAmount: 2360,
    status: 'Overdue',
  },
  {
    libraryId: '20000000-0000-4000-8000-000000000004',
    tenant: 'Vikramshila Scholars',
    invoiceId: 'INV-2026-0004',
    dueDate: '2026-05-25',
    daysOverdue: 21,
    agingBucket: '8-30d',
    outstandingAmount: 680,
    status: 'Partially Paid',
  },
  {
    libraryId: '20000000-0000-4000-8000-000000000005',
    tenant: 'Chanakya Civil Desk',
    invoiceId: 'INV-2026-0005',
    dueDate: '2026-04-28',
    daysOverdue: 48,
    agingBucket: '31-60d',
    outstandingAmount: 2360,
    status: 'Failed',
  },
];
