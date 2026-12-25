import type { DailySettlementRecord } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { escapeSettlementHtml } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementCsvExcel';
import {
  adminAccountsDailySettlementFormatCurrency,
  normalizeSettlementCurrency,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';

export interface DailySettlementSummaryPrintLabels {
  locale?: string;
  title?: string;
  heading?: string;
  scope?: string;
  filter?: string;
  records?: string;
  totalHandover?: string;
  handover?: string;
  netVariance?: string;
  colDate?: string;
  colShift?: string;
  colBranch?: string;
  colManager?: string;
  colCurrency?: string;
  colOpening?: string;
  colCashIn?: string;
  colUpiIn?: string;
  colExpenses?: string;
  colHandover?: string;
  colVariance?: string;
  colStatus?: string;
  footer?: string;
  generatedOn?: string;
}

export function printDailySettlementSummary(
  records: DailySettlementRecord[],
  scopeLabel: string,
  dateModeLabel: string,
  labels: DailySettlementSummaryPrintLabels = {},
): void {
  if (typeof window === 'undefined') return;
  const printWindow = window.open('', '_blank', 'width=850,height=750');
  if (!printWindow) { window.print(); return; }
  printWindow.opener = null;
  const esc = escapeSettlementHtml;
  const intlLocale = labels.locale === 'hi' ? 'hi-IN' : 'en-IN';
  const totalsByCurrency = new Map<string, { handover: number; variance: number }>();
  for (const r of records) {
    const cur = normalizeSettlementCurrency(r.currency);
    const prev = totalsByCurrency.get(cur) ?? { handover: 0, variance: 0 };
    totalsByCurrency.set(cur, { handover: prev.handover + r.actualHandoverCash, variance: prev.variance + r.difference });
  }
  const summaryTotalsHtml = totalsByCurrency.size === 0
    ? `<div><strong>${esc(labels.totalHandover ?? 'Total Handover Cash')}:</strong> ${esc(adminAccountsDailySettlementFormatCurrency(0, intlLocale, 'INR'))}</div>`
    : Array.from(totalsByCurrency.entries()).map(([cur, t]) => `<div><strong>${esc(cur)} ${esc(labels.handover ?? 'Handover')}:</strong> ${esc(adminAccountsDailySettlementFormatCurrency(t.handover, intlLocale, cur))} · <strong>${esc(labels.netVariance ?? 'Net Variance')}:</strong> ${esc(adminAccountsDailySettlementFormatCurrency(t.variance, intlLocale, cur))}</div>`).join('');
  const css = '@page{size:landscape;margin:12mm}body{font-family:system-ui,-apple-system,sans-serif;color:#0f172a;margin:0;padding:15px;font-size:11px}.header{display:flex;justify-content:space-between;border-bottom:2px solid #059669;padding-bottom:10px;margin-bottom:15px}.title{font-size:18px;font-weight:800;color:#047857;text-transform:uppercase}table{width:100%;border-collapse:collapse;margin-top:10px;font-size:11px}th{background:#047857;color:#fff;padding:8px 6px;text-align:left}td{padding:6px;border-bottom:1px solid #e2e8f0}tr:nth-child(even){background-color:#f8fafc}.footer{border-top:1px solid #e2e8f0;margin-top:25px;padding-top:10px;font-size:10px;color:#64748b;display:flex;justify-content:space-between}';
  const rowsHtml = records.map((r) => {
    const cur = normalizeSettlementCurrency(r.currency);
    const fmt = (amt: number) => esc(adminAccountsDailySettlementFormatCurrency(amt, intlLocale, cur));
    return `<tr><td>${esc(r.date)}</td><td>${esc(r.shiftName)}</td><td>${esc(r.branchName)}</td><td>${esc(r.managerName)}</td><td>${esc(cur)}</td><td style="text-align:right;font-family:monospace">${fmt(r.openingCash)}</td><td style="text-align:right;font-family:monospace">${fmt(r.cashCollected)}</td><td style="text-align:right;font-family:monospace">${fmt(r.upiCollected)}</td><td style="text-align:right;font-family:monospace;color:#b91c1c">${fmt(r.expensesPaid)}</td><td style="text-align:right;font-family:monospace;font-weight:bold;color:#047857">${fmt(r.actualHandoverCash)}</td><td style="text-align:right;font-family:monospace;font-weight:bold;color:${r.difference < 0 ? '#b91c1c' : '#047857'}">${fmt(r.difference)}</td><td>${esc(r.status.replace(/_/g, ' '))}</td></tr>`;
  }).join('');
  const html = `<!DOCTYPE html><html><head><title>${esc(labels.title ?? 'Smart Library - Daily Cash Handover Closing Summary')}</title><style>${css}</style></head><body><div class="header"><div><div class="title">${esc(labels.heading ?? 'SMART LIBRARY NETWORK · DAILY SETTLEMENT REPORT')}</div><div style="font-size:11px;color:#64748b">${esc(labels.scope ?? 'Scope')}: ${esc(scopeLabel)} · ${esc(labels.filter ?? 'Filter')}: ${esc(dateModeLabel)}</div></div><div style="text-align:right"><div><strong>${esc(labels.records ?? 'Records')}:</strong> ${records.length}</div>${summaryTotalsHtml}</div></div><table><thead><tr><th>${esc(labels.colDate ?? 'Date')}</th><th>${esc(labels.colShift ?? 'Shift')}</th><th>${esc(labels.colBranch ?? 'Branch')}</th><th>${esc(labels.colManager ?? 'Manager')}</th><th>${esc(labels.colCurrency ?? 'Currency')}</th><th style="text-align:right">${esc(labels.colOpening ?? 'Opening')}</th><th style="text-align:right">${esc(labels.colCashIn ?? 'Cash In')}</th><th style="text-align:right">${esc(labels.colUpiIn ?? 'UPI In')}</th><th style="text-align:right">${esc(labels.colExpenses ?? 'Expenses')}</th><th style="text-align:right">${esc(labels.colHandover ?? 'Handover')}</th><th style="text-align:right">${esc(labels.colVariance ?? 'Variance')}</th><th>${esc(labels.colStatus ?? 'Status')}</th></tr></thead><tbody>${rowsHtml}</tbody></table><div class="footer"><span>${esc(labels.footer ?? 'Treasury & Accounts Audit Division · Smart Library Systems')}</span><span>${esc(labels.generatedOn ?? 'Generated on')}: ${esc(new Date().toLocaleDateString(intlLocale))}</span></div><script>window.onload=function(){window.print();};</script></body></html>`;
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
