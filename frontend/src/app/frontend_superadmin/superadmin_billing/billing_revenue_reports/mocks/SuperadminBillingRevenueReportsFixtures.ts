import type { OverdueTenantRecord } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/types/SuperadminBillingRevenueReportsTypes';

export const SAMPLE_OVERDUE_RECORDS: OverdueTenantRecord[] = [
  { id: '1', tenant: 'Pinnacle Study Spaces', invoiceId: 'INV-2026-0004', daysOverdue: 22, amount: 2950, contact: 'Vikram Joshi', phone: '+91 97111 88223' },
  { id: '2', tenant: 'Vanguard Learning Hub', invoiceId: 'INV-2026-0006', daysOverdue: 14, amount: 11800, contact: 'Anjali Deshmukh', phone: '+91 99222 33445' },
  { id: '3', tenant: 'Chanakya Reading Hall', invoiceId: 'INV-2026-0008', daysOverdue: 48, amount: 5900, contact: 'Sunil Verma', phone: '+91 98333 44556' },
];
