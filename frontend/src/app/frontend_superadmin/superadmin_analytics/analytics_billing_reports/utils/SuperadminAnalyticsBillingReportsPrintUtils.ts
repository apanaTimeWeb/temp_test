import type { BillingReportTableRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';
import { formatBillingCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/utils/SuperadminAnalyticsBillingReportsFormatters';

/** Prints billing reports roster in 1 landscape page without overflow. */
const escapeHtml = (v: unknown) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export interface BillingPrintLabels {
  readonly subtitle?: string;
  readonly generated?: string;
  readonly confidential?: string;
  readonly totalRecords?: string;
  readonly grossBilled?: string;
  readonly settledPaid?: string;
  readonly overdueInvoices?: string;
  readonly footerLeft?: string;
  readonly footerRight?: string;
}

export function printBillingReportsRoster(
  records: readonly BillingReportTableRecord[],
  title = 'SuperAdmin Billing & Revenue Analytics Report',
  currency = 'INR',
  locale = 'en-IN',
  labels: BillingPrintLabels = {},
): void {
  if (typeof window === 'undefined') return;
  const printWindow = window.open('', '_blank', 'width=1000,height=700');
  if (!printWindow) {
    window.print();
    return;
  }
  printWindow.opener = null;
  const dateStr = new Date().toLocaleDateString(locale, {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const totalAmountMinor = records.reduce((acc, r) => acc + (r.amountMinor || 0), 0);
  const paidCount = records.filter((r) => r.paymentStatus === 'PAID').length;
  const overdueCount = records.filter((r) => r.paymentStatus === 'OVERDUE').length;
  const subtitle = labels.subtitle ?? 'Platform Financial Records & Invoice Settlement Roster';
  const generated = labels.generated ?? 'Generated:';
  const confidential = labels.confidential ?? 'Confidential SuperAdmin Financial Export';
  const totalRecordsLabel = labels.totalRecords ?? 'Total Records';
  const grossBilledLabel = labels.grossBilled ?? 'Gross Billed Value';
  const settledPaidLabel = labels.settledPaid ?? 'Settled (PAID)';
  const overdueLabel = labels.overdueInvoices ?? 'Overdue Invoices';
  const footerLeft = labels.footerLeft ?? 'Smart Library SaaS System · SuperAdmin Financial Reports';
  const footerRight = labels.footerRight ?? 'Confidential — Internal System Output';

  const html = `<!DOCTYPE html><html><head><title>${escapeHtml(title)}</title><style>
@page { size: landscape; margin: 8mm 6mm; } * { box-sizing: border-box; }
body { font-family: system-ui, sans-serif; color: rgb(15, 23, 42); margin: 0; padding: 10px; font-size: 8.5pt; line-height: 1.25; }
.header { display: flex; justify-content: space-between; border-bottom: 2px solid rgb(49, 46, 129); padding-bottom: 8px; margin-bottom: 8px; }
.title { font-size: 15px; font-weight: 800; text-transform: uppercase; color: rgb(49, 46, 129); }
.kpi-strip { display: flex; gap: 8px; margin-bottom: 8px; }
.kpi-chip { flex: 1; padding: 4px 8px; background: rgb(248, 250, 252); border: 1px solid rgb(226, 232, 240); border-radius: 4px; font-size: 8.5px; }
.kpi-chip strong { font-size: 10.5px; color: rgb(49, 46, 129); display: block; }
table { width: 100%; border-collapse: collapse; font-size: 8pt; table-layout: fixed; }
th { background-color: rgb(241, 245, 249); text-align: left; padding: 4px 5px; border: 1px solid rgb(203, 213, 225); font-weight: 700; font-size: 7.5pt; }
td { padding: 4px 5px; border: 1px solid rgb(226, 232, 240); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.badge { display: inline-block; padding: 1px 4px; border-radius: 3px; font-size: 7.5px; font-weight: 700; }
.badge-paid { background: rgb(220, 252, 231); color: rgb(21, 128, 61); } .badge-overdue { background: rgb(254, 226, 226); color: rgb(185, 28, 28); } .badge-pending { background: rgb(254, 243, 199); color: rgb(180, 83, 9); }
</style></head><body>
<div class="header"><div><div class="title">${escapeHtml(title)}</div><div style="font-size: 9.5px; color: rgb(100, 116, 139);">${escapeHtml(subtitle)}</div></div><div style="font-size: 8.5px; text-align: right; color: rgb(71, 85, 105);"><div><strong>${escapeHtml(generated)}</strong> ${escapeHtml(dateStr)}</div><div>${escapeHtml(confidential)}</div></div></div>
<div class="kpi-strip"><div class="kpi-chip"><span>${escapeHtml(totalRecordsLabel)}</span><strong>${records.length}</strong></div><div class="kpi-chip"><span>${escapeHtml(grossBilledLabel)}</span><strong>${escapeHtml(formatBillingCurrency(totalAmountMinor, currency, locale))}</strong></div><div class="kpi-chip"><span>${escapeHtml(settledPaidLabel)}</span><strong>${paidCount}</strong></div><div class="kpi-chip"><span>${escapeHtml(overdueLabel)}</span><strong>${overdueCount}</strong></div></div>
<table><thead><tr><th scope="col" style="width: 11%;">Invoice No</th><th scope="col" style="width: 21%;">Library Name</th><th scope="col" style="width: 13%;">Branch</th><th scope="col" style="width: 9%;">Plan</th><th scope="col" style="width: 8%;">Cycle</th><th scope="col" style="width: 10%;">Amount</th><th scope="col" style="width: 9%;">Status</th><th scope="col" style="width: 9%;">Method</th><th scope="col" style="width: 10%;">Date</th></tr></thead>
<tbody>${records.map((r) => `<tr><td><strong>${escapeHtml(r.invoiceNumber)}</strong></td><td>${escapeHtml(r.libraryName)}</td><td>${escapeHtml(r.branchName)}</td><td>${escapeHtml(r.planName)}</td><td>${escapeHtml(r.billingCycle)}</td><td>${escapeHtml(formatBillingCurrency(r.amountMinor, currency, locale))}</td><td><span class="badge ${r.paymentStatus === 'PAID' ? 'badge-paid' : r.paymentStatus === 'OVERDUE' ? 'badge-overdue' : 'badge-pending'}">${escapeHtml(r.paymentStatus)}</span></td><td>${escapeHtml(r.paymentMethod)}</td><td>${escapeHtml(r.invoiceDate)}</td></tr>`).join('')}</tbody></table>
<div style="margin-top: 10px; font-size: 8px; color: rgb(148, 163, 184); display: flex; justify-content: space-between; border-top: 1px solid rgb(226, 232, 240); padding-top: 4px;"><span>${escapeHtml(footerLeft)}</span><span>${escapeHtml(footerRight)}</span></div>
<script>window.onload = function() { window.print(); }</script></body></html>`.trim();

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
