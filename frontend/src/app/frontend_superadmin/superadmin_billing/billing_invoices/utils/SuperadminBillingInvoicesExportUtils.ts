'use client';

// RESPONSIBILITY: Export billing invoices as formula-safe CSV and HTML-escaped Excel (.xls). Zero barrel re-exports.
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';

/**
 * Downloads invoices as an Excel (.xls) spreadsheet with HTML formatting.
 */
const escapeHtml = (v: unknown) => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const escapeExcelCell = (v: unknown) => { const s = String(v ?? ''); return escapeHtml(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s); };
const escapeCsvCell = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };

export function downloadSuperadminInvoicesExcel(
  invoices: SuperadminBillingInvoiceSample[],
  filename = 'superadmin_invoices_statement.xls'
): void {
  const tableRows = invoices
    .map((inv, idx) => {
      const statusColor =
        inv.status === 'Paid'
          ? 'rgb(5, 150, 105)'
          : inv.status === 'Overdue' || inv.status === 'Failed'
            ? 'rgb(225, 29, 72)'
            : inv.status === 'Refunded'
              ? 'rgb(109, 40, 217)'
              : 'rgb(180, 83, 9)';
      return `
      <tr style="background-color: ${idx % 2 === 0 ? 'rgb(255, 255, 255)' : 'rgb(248, 250, 252)'};">
        <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); font-weight: bold; font-family: monospace;">${escapeExcelCell(inv.id)}</td>
        <td style="padding: 8px; border: 1px solid rgb(203, 213, 225);">${escapeExcelCell(inv.tenant)}</td>
        <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); text-align: center;">${escapeExcelCell(inv.date)}</td>
        <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); text-align: right; font-weight: bold;">₹${inv.amount.toLocaleString('en-IN')}</td>
        <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); text-align: center; color: ${statusColor}; font-weight: bold;">${escapeExcelCell(inv.status)}</td>
        <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); text-align: center;">${escapeExcelCell(inv.method)}</td>
        <td style="padding: 8px; border: 1px solid rgb(203, 213, 225); font-family: monospace; font-size: 10pt;">${escapeExcelCell(inv.gst)}</td>
      </tr>`;
    })
    .join('');

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
  <head>
    <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Billing Invoices</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
    <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
    <style>
      body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
      table { border-collapse: collapse; width: 100%; }
      th { background-color: rgb(79, 70, 229); color: white; padding: 10px; font-weight: bold; border: 1px solid rgb(67, 56, 202); text-align: left; }
    </style>
  </head>
  <body>
    <h2>Smart Library SaaS - Invoices & Billing Statement</h2>
    <p>Export Date: ${escapeHtml(new Date().toLocaleString('en-IN'))} | Total Invoices: ${invoices.length}</p>
    <table>
      <thead>
        <tr>
          <th scope="col">Invoice ID</th>
          <th scope="col">Tenant / Library</th>
          <th scope="col">Invoice Date</th>
          <th scope="col">Amount (INR)</th>
          <th scope="col">Status</th>
          <th scope="col">Payment Method</th>
          <th scope="col">GST Identification</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>
  </body>
  </html>`;

  const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads invoices as a standard comma-separated CSV file.
 */
export function downloadSuperadminInvoicesCsv(
  invoices: SuperadminBillingInvoiceSample[],
  filename = 'superadmin_invoices_statement.csv'
): void {
  const headers = ['Invoice ID', 'Tenant', 'Date', 'Amount', 'Status', 'Method', 'GSTIN'];
  const rows = invoices.map((inv) => [inv.id, inv.tenant, inv.date, inv.amount, inv.status, inv.method, inv.gst].map(escapeCsvCell));
  const csvContent = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
