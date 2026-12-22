'use client';

// RESPONSIBILITY: Formula-safe CSV export for billing_transactions ledger (Strict WET).
import type { SuperadminPaymentTransaction } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/types/SuperadminBillingTransactionsTypes';

const escapeCsvCell = (value: unknown): string => {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function downloadSuperadminTransactionsCsv(
  transactions: SuperadminPaymentTransaction[],
  filename = 'superadmin_payment_transactions_ledger.csv',
): void {
  const headers = ['Transaction ID', 'Invoice ID', 'Tenant', 'Date', 'Gross (INR)', 'Fee', 'Net (INR)', 'Method', 'Gateway', 'UTR', 'Status'];
  const rows = transactions.map((t) =>
    [t.id, t.invoiceId, t.tenant, t.date, t.amount, t.fee, t.netAmount, t.method, t.gateway, t.utr, t.status]
      .map(escapeCsvCell)
      .join(','),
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
