import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';

const escapeHtml = (v: unknown) => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export function generateSuperadminInvoicePrintHtml(invoice: SuperadminBillingInvoiceSample): string {
  const amountPaise = Math.round((Number(invoice.amount) || 0) * 100);
  const subtotalPaise = invoice.subtotal !== undefined
    ? Math.round(Number(invoice.subtotal) * 100)
    : Math.round(amountPaise / 1.18);
  const totalTaxPaise = amountPaise > 0 ? Math.max(0, amountPaise - subtotalPaise) : Math.round(subtotalPaise * 0.18);
  const subtotal = subtotalPaise / 100;
  const totalTax = totalTaxPaise / 100;
  const cgstVal = invoice.cgst ?? Math.floor(totalTaxPaise / 2) / 100;
  const sgstVal = invoice.sgst ?? (totalTaxPaise - Math.floor(totalTaxPaise / 2)) / 100;
  const isIntraState = Boolean(invoice.cgst && invoice.sgst);
  const badgeClass =
    invoice.status === 'Paid'
      ? 'badge-paid'
      : invoice.status === 'Overdue' || invoice.status === 'Failed'
        ? 'badge-due'
        : invoice.status === 'Refunded'
          ? 'badge-refunded'
          : 'badge-pending';

  return `
    <!DOCTYPE html><html><head><title>Tax Invoice - #${escapeHtml(invoice.id)}</title><style>
@page { size: portrait; margin: 12mm 10mm; } * { box-sizing: border-box; }
body { font-family: system-ui, sans-serif; color: rgb(15, 23, 42); margin: 0; padding: 15px; font-size: 9pt; line-height: 1.4; }
.header { display: flex; justify-content: space-between; border-bottom: 2px solid rgb(49, 46, 129); padding-bottom: 12px; margin-bottom: 12px; }
.company-name { font-size: 16px; font-weight: 800; color: rgb(49, 46, 129); }
.muted { color: rgb(100, 116, 139); font-size: 8.5pt; }
.grid-2 { display: flex; justify-content: space-between; gap: 20px; margin-bottom: 16px; }
.box { flex: 1; padding: 10px; background: rgb(248, 250, 252); border: 1px solid rgb(226, 232, 240); border-radius: 6px; }
.box-title { font-size: 8pt; font-weight: 700; text-transform: uppercase; color: rgb(71, 85, 105); margin-bottom: 4px; }
table { width: 100%; border-collapse: collapse; font-size: 8.5pt; margin-bottom: 14px; }
th { background: rgb(241, 245, 249); color: rgb(15, 23, 42); padding: 6px 8px; border: 1px solid rgb(203, 213, 225); text-align: left; font-size: 8pt; text-transform: uppercase; }
td { padding: 6px 8px; border: 1px solid rgb(226, 232, 240); } .text-right { text-align: right; } .text-center { text-align: center; }
.totals-table { width: 280px; margin-left: auto; border-collapse: collapse; }
.totals-table td { padding: 4px 8px; border: none; }
.totals-table tr.grand-total td { font-size: 11pt; font-weight: 800; border-top: 2px solid rgb(49, 46, 129); color: rgb(49, 46, 129); }
.footer { margin-top: 24px; border-top: 1px solid rgb(226, 232, 240); padding-top: 8px; font-size: 8pt; color: rgb(148, 163, 184); display: flex; justify-content: space-between; }
.badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-weight: 700; font-size: 8pt; }
.badge-paid { background: rgb(220, 252, 231); color: rgb(21, 128, 61); } .badge-due { background: rgb(254, 226, 226); color: rgb(185, 28, 28); } .badge-pending { background: rgb(254, 243, 199); color: rgb(180, 83, 9); } .badge-refunded { background: rgb(237, 233, 254); color: rgb(109, 40, 217); }
</style></head><body>
<div class="header"><div><div class="company-name">SMART LIBRARY SAAS PLATFORM</div><div class="muted">Cloud Library ERP & Management Solutions</div><div class="muted">GSTIN: 07AAACS9988D1Z2 · SAC: 998313 (IT SaaS Provisioning)</div></div><div class="text-right"><div style="font-size: 14px; font-weight: 800;">TAX INVOICE #${escapeHtml(invoice.id)}</div><div class="muted">Date: <strong>${escapeHtml(invoice.date)}</strong></div><div class="muted">Due Date: <strong>${escapeHtml(invoice.dueDate || '—')}</strong></div><div style="margin-top: 4px;"><span class="badge ${badgeClass}">${escapeHtml(invoice.status)}</span></div></div></div>
<div class="grid-2"><div class="box"><div class="box-title">Billed To (Customer)</div><div style="font-weight: 700; font-size: 10pt;">${escapeHtml(invoice.tenant)}</div>${invoice.legalName ? `<div>${escapeHtml(invoice.legalName)}</div>` : ''}<div class="muted">${escapeHtml(invoice.billingAddress || '—')}</div><div class="muted">${escapeHtml(invoice.cityStatePin || '—')}</div></div><div class="box"><div class="box-title">Tax & Payment Profile</div><div><strong>GSTIN:</strong> ${escapeHtml(invoice.gst || '—')}</div><div><strong>Contact:</strong> ${escapeHtml(invoice.contact || '—')}</div><div class="muted"><strong>Email:</strong> ${escapeHtml(invoice.email || '—')}</div><div class="muted"><strong>Payment Mode:</strong> ${escapeHtml(invoice.method || '—')} (${escapeHtml(invoice.gateway || '—')})</div></div></div>
<table><thead><tr><th scope="col">Item & Description</th><th scope="col" class="text-center" style="width: 14%;">SAC Code</th><th scope="col" class="text-center" style="width: 10%;">Qty</th><th scope="col" class="text-right" style="width: 18%;">Rate</th><th scope="col" class="text-right" style="width: 20%;">Taxable Amount</th></tr></thead>
<tbody>${(invoice.items || [{ description: invoice.planName || 'Platform SaaS Subscription', quantity: 1, rate: subtotal, amount: subtotal, sacCode: '998313' }]).map((item) => `<tr><td><strong>${escapeHtml(item.description)}</strong></td><td class="text-center">${escapeHtml(item.sacCode || '998313')}</td><td class="text-center">${item.quantity}</td><td class="text-right">₹${item.rate.toLocaleString('en-IN')}</td><td class="text-right"><strong>₹${item.amount.toLocaleString('en-IN')}</strong></td></tr>`).join('')}</tbody></table>
<table class="totals-table"><tr><td>Subtotal:</td><td class="text-right">₹${subtotal.toLocaleString('en-IN')}</td></tr>${isIntraState ? `<tr><td>CGST (9%):</td><td class="text-right">₹${cgstVal.toLocaleString('en-IN')}</td></tr><tr><td>SGST (9%):</td><td class="text-right">₹${sgstVal.toLocaleString('en-IN')}</td></tr>` : `<tr><td>IGST (18%):</td><td class="text-right">₹${(invoice.igst ?? totalTax).toLocaleString('en-IN')}</td></tr>`}<tr class="grand-total"><td>Total Amount:</td><td class="text-right">₹${invoice.amount.toLocaleString('en-IN')}</td></tr></table>
<div class="footer"><span>Computer Generated Invoice · Valid without Physical Signature</span><span>Page 1 of 1</span></div>
<script>window.onload = function() { window.print(); }</script></body></html>`.trim();
}
