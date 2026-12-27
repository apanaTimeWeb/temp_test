import type { AdminFinancePayment } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsComponentTypes';
import { formatDate } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsFormat';
import { formatAdminFinancePaymentsInr } from '@/app/frontend_admin/admin_finance/finance_payments/utils/formatAdminFinancePaymentsInr';
import {
  ADMIN_FINANCE_INVOICE_CSS,
  calculateInvoiceAmounts,
  type InvoiceCalculations,
} from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinanceInvoiceCalculations';

export { calculateInvoiceAmounts, type InvoiceCalculations };

function escapeInvoiceHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function generateInvoicePrintHtml(payment: AdminFinancePayment, calcs: InvoiceCalculations): string {
  const currencyCode = payment.currencyCode ?? 'INR';
  const fmt = (val: number) => escapeInvoiceHtml(formatAdminFinancePaymentsInr(val, Number.isInteger(val) ? 0 : 2, currencyCode));
  return `
    <!DOCTYPE html><html><head><title>Tax Invoice - ${escapeInvoiceHtml(calcs.invoiceNumber)}</title><style>${ADMIN_FINANCE_INVOICE_CSS}</style></head>
      <body>
        <div class="header">
          <div><div class="logo-area">LIBRARY MANAGEMENT</div><div style="color: #64748b; font-size: 12px; margin-top: 3px;">Branch: ${escapeInvoiceHtml(payment.branch || '—')} · Tax Invoice (SAC 999293)</div></div>
          <div style="text-align: right;"><span class="badge">ORIGINAL TAX INVOICE</span><div style="font-size: 16px; font-weight: bold; margin-top: 6px;">${escapeInvoiceHtml(calcs.invoiceNumber)}</div><div style="color: #64748b; font-size: 12px;">Date: ${escapeInvoiceHtml(formatDate(payment.date))}</div></div>
        </div>
        <div class="info-grid">
          <div class="card"><div class="card-title">Billed To (Student)</div><div style="font-size: 14px; font-weight: bold; color: #0f172a;">${escapeInvoiceHtml(payment.studentName)}</div><div style="color: #475569; margin-top: 2px;">Smart ID: <strong>${escapeInvoiceHtml(payment.smartId)}</strong></div><div style="color: #475569; margin-top: 2px;">Branch Allotted: ${escapeInvoiceHtml(payment.branch || '—')}</div></div>
          <div class="card"><div class="card-title">Payment Reference</div><div>Mode: <strong>${escapeInvoiceHtml(payment.mode.toUpperCase())}</strong></div><div>Txn Ref: <strong>${escapeInvoiceHtml(payment.txnId || 'Counter / Cash Entry')}</strong></div><div>Status: <strong style="color: #166534;">Paid in Full</strong></div></div>
        </div>
        <table>
          <thead><tr><th>#</th><th>Service Description</th><th>SAC Code</th><th style="text-align: right;">Taxable Value</th><th style="text-align: right;">CGST (${escapeInvoiceHtml(calcs.cgstRatePercent)}%)</th><th style="text-align: right;">SGST (${escapeInvoiceHtml(calcs.sgstRatePercent)}%)</th><th style="text-align: right;">Total (${escapeInvoiceHtml(currencyCode)})</th></tr></thead>
          <tbody><tr>
            <td>1</td><td><strong>Library Reading Room Access & Desk Subscription</strong><br/><span style="color:#64748b; font-size:11px;">Study seat access, high-speed WiFi, silent study facilities</span></td><td>999293</td>
            <td style="text-align: right;">${fmt(calcs.taxableAmount)}</td><td style="text-align: right;">${fmt(calcs.cgst)}</td><td style="text-align: right;">${fmt(calcs.sgst)}</td><td style="text-align: right; font-weight: bold;">${fmt(calcs.totalAmount)}</td>
          </tr></tbody>
        </table>
        <table class="totals-table">
          <tr><td>Taxable Subtotal:</td><td style="text-align: right; font-weight: bold;">${fmt(calcs.taxableAmount)}</td></tr>
          <tr><td>CGST (${escapeInvoiceHtml(calcs.cgstRatePercent)}%):</td><td style="text-align: right;">${fmt(calcs.cgst)}</td></tr>
          <tr><td>SGST (${escapeInvoiceHtml(calcs.sgstRatePercent)}%):</td><td style="text-align: right;">${fmt(calcs.sgst)}</td></tr>
          <tr class="grand-total"><td>Total Amount:</td><td style="text-align: right;">${fmt(calcs.totalAmount)}</td></tr>
        </table>
        <div class="footer"><p>Smart Library Services Pvt. Ltd. · System Generated Tax Invoice · Thank you for studying with us!</p></div>
        <script>window.onload = function() { window.print(); };</script>
      </body></html>
  `;
}
