'use client';

import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';

/**
 * Opens a print dialog for invoice roster.
 */
const escapeHtml = (v: unknown) => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const formatMoney = (amount: number, currency = 'INR') => {
  const code = (currency || 'INR').trim().toUpperCase();
  try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: code, maximumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount); } catch { return `${code} ${amount.toLocaleString('en-IN')}`; }
};
const groupTotals = (items: SuperadminBillingInvoiceSample[]) => {
  const map = new Map<string, number>();
  for (const inv of items) map.set((inv.currency || 'INR').trim().toUpperCase(), (map.get((inv.currency || 'INR').trim().toUpperCase()) ?? 0) + (inv.amount || 0));
  return map.size === 0 ? formatMoney(0, 'INR') : Array.from(map.entries()).map(([cur, amt]) => formatMoney(amt, cur)).join(' + ');
};
export function printSuperadminInvoicesRoster(invoices: SuperadminBillingInvoiceSample[], title = 'Invoices Statement'): void {
  const printWindow = window.open('', '_blank', 'width=1100,height=800');
  if (!printWindow) return;
  printWindow.opener = null;
  const totalText = groupTotals(invoices), paidText = groupTotals(invoices.filter((i) => i.status === 'Paid')), overdueText = groupTotals(invoices.filter((i) => i.status === 'Overdue'));

  const rowsHtml = invoices
    .map((inv, idx) => {
      const badgeStyle =
        inv.status === 'Paid'
          ? 'background: rgb(220, 252, 231); color: rgb(21, 128, 61);'
          : inv.status === 'Overdue' || inv.status === 'Failed'
            ? 'background: rgb(255, 228, 230); color: rgb(225, 29, 72);'
            : inv.status === 'Refunded'
              ? 'background: rgb(237, 233, 254); color: rgb(109, 40, 217);'
              : 'background: rgb(254, 243, 199); color: rgb(180, 83, 9);';
      return `
    <tr style="background: ${idx % 2 === 0 ? 'white' : 'rgb(248, 250, 252)'}; page-break-inside: avoid;">
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); font-family: monospace; font-weight: 700; font-size: 10px;">${escapeHtml(inv.id)}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); font-weight: 600; font-size: 10px;">${escapeHtml(inv.tenant)}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); color: rgb(100, 116, 139); text-align: center; font-size: 9.5px;">${escapeHtml(inv.date)}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); text-align: right; font-weight: 700; color: rgb(5, 150, 105); font-size: 10px;">${escapeHtml(formatMoney(inv.amount, inv.currency))}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); text-align: center; font-size: 9px;"><span style="display:inline-block; padding: 1px 6px; border-radius: 9999px; font-weight: 700; ${badgeStyle}">${escapeHtml(inv.status)}</span></td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); text-align: center; color: rgb(71, 85, 105); font-size: 9.5px;">${escapeHtml(inv.method)}</td>
      <td style="padding: 5px 6px; border: 1px solid rgb(203, 213, 225); font-family: monospace; font-size: 9.5px; color: rgb(100, 116, 139);">${escapeHtml(inv.gst)}</td>
    </tr>`;
    })
    .join('');

  const html = `
  <!DOCTYPE html>
  <html>
    <head>
      <title>${escapeHtml(title)} - Smart Library SaaS</title>
      <meta charset="utf-8" />
      <style>
        @page { size: landscape; margin: 8mm 6mm; }
        *, *::before, *::after { box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: rgb(15, 23, 42); margin: 0; padding: 10px; font-size: 10px; line-height: 1.3; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid rgb(79, 70, 229); padding-bottom: 8px; margin-bottom: 10px; }
        .title { font-size: 18px; font-weight: 800; color: rgb(30, 27, 75); margin: 0; text-transform: uppercase; letter-spacing: 0.5px; }
        .subtitle { font-size: 10px; color: rgb(100, 116, 139); margin-top: 2px; }
        .kpis { display: flex; gap: 10px; margin-bottom: 10px; }
        .kpi { flex: 1; padding: 6px 10px; background: rgb(248, 250, 252); border: 1px solid rgb(226, 232, 240); border-radius: 6px; display: flex; justify-content: space-between; align-items: center; }
        .kpi-label { font-size: 9px; color: rgb(100, 116, 139); text-transform: uppercase; font-weight: 700; }
        .kpi-val { font-size: 14px; font-weight: 800; color: rgb(15, 23, 42); }
        table { width: 100%; border-collapse: collapse; font-size: 10px; table-layout: fixed; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th { background: rgb(30, 27, 75); color: white; text-align: left; padding: 6px; font-size: 9px; text-transform: uppercase; letter-spacing: 0.05em; border: 1px solid rgb(49, 46, 129); }
        @media print {
          body { padding: 0; }
          .no-print { display: none !important; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1 class="title">${escapeHtml(title)}</h1>
          <p class="subtitle">Smart Library SaaS SuperAdmin Console • Generated: ${escapeHtml(new Date().toLocaleString('en-IN'))}</p>
        </div>
        <div class="no-print" style="display:flex;gap:8px;">
          <button onclick="window.print()" style="background:rgb(79, 70, 229);color:white;border:none;padding:6px 14px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">Print Statement</button>
          <button onclick="window.close()" style="background:rgb(241, 245, 249);color:rgb(71, 85, 105);border:1px solid rgb(203, 213, 225);padding:6px 12px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;">Close</button>
        </div>
      </div>
      <div class="kpis">
        <div class="kpi"><span class="kpi-label">Total Invoices:</span><span class="kpi-val">${invoices.length}</span></div>
        <div class="kpi"><span class="kpi-label">Total Amount:</span><span class="kpi-val">${escapeHtml(totalText)}</span></div>
        <div class="kpi"><span class="kpi-label">Paid Realized:</span><span class="kpi-val" style="color:rgb(5, 150, 105);">${escapeHtml(paidText)}</span></div>
        <div class="kpi"><span class="kpi-label">Overdue Outstanding:</span><span class="kpi-val" style="color:rgb(225, 29, 72);">${escapeHtml(overdueText)}</span></div>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col" style="width: 15%;">Invoice ID</th>
            <th scope="col" style="width: 25%;">Tenant / Library</th>
            <th scope="col" style="width: 12%; text-align: center;">Date</th>
            <th scope="col" style="width: 15%; text-align: right;">Amount</th>
            <th scope="col" style="width: 12%; text-align: center;">Status</th>
            <th scope="col" style="width: 11%; text-align: center;">Method</th>
            <th scope="col" style="width: 10%;">GSTIN</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </body>
  </html>`;

  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 500);
}
