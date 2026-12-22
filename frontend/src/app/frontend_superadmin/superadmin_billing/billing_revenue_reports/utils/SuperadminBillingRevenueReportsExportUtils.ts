'use client';

// RESPONSIBILITY: Formula-safe CSV export for billing_revenue_reports aging report (Strict WET).
import type { OverdueTenantRecord } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/types/SuperadminBillingRevenueReportsTypes';

const escapeCsvCell = (value: unknown): string => {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function downloadOverdueAgingCsv(
  records: OverdueTenantRecord[],
  filename = 'superadmin_overdue_aging_report.csv',
): void {
  const headers = ['Tenant', 'Invoice ID', 'Days Overdue', 'Amount (INR)', 'Contact', 'Phone'];
  const rows = records.map((r) =>
    [r.tenant, r.invoiceId, r.daysOverdue, r.amount, r.contact, r.phone].map(escapeCsvCell).join(','),
  );
  const blob = new Blob(['\uFEFF', [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
