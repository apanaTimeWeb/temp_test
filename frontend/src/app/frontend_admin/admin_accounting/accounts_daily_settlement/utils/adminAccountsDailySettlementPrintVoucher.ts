import type { DailySettlementRecord } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { escapeSettlementHtml } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementCsvExcel';
import {
  formatPaiseToRupees,
  formatSettlementDate,
  normalizeSettlementCurrency,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';

const VOUCHER_CSS = `
  @page { size: A5 landscape; margin: 10mm; }
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 15px; font-size: 12px; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #059669; padding-bottom: 8px; margin-bottom: 12px; }
  .logo { font-size: 16px; font-weight: 800; color: #047857; text-transform: uppercase; }
  .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; text-transform: uppercase; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 15px; }
  .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; }
  .box-title { font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase; margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 11px; }
  th { background: #047857; color: #fff; padding: 6px; text-align: left; } td { padding: 6px; border-bottom: 1px solid #e2e8f0; }
  .highlight-row { background: #f0fdf4; font-weight: bold; }
  .footer { border-top: 1px solid #e2e8f0; padding-top: 15px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; margin-top: 20px; }
  .signature-box { width: 200px; border-top: 1px solid #000; text-align: center; padding-top: 4px; }
`;

export interface DailySettlementVoucherPrintLabels {
  locale?: string;
  voucherTitle?: string;
  org?: string;
  subtitle?: string;
  badge?: string;
  date?: string;
  shift?: string;
  branchShiftTitle?: string;
  handedOverBy?: string;
  notes?: string;
  auditStatusTitle?: string;
  status?: string;
  approvedBy?: string;
  pendingAudit?: string;
  bankRef?: string;
  particularsHeader?: string;
  amountHeader?: string;
  rowOpening?: string;
  rowCashIn?: string;
  rowUpiIn?: string;
  rowExpenses?: string;
  rowExpected?: string;
  rowActual?: string;
  rowVariance?: string;
  exactMatch?: string;
  resolutionLabel?: string;
  resDeductSalary?: string;
  resCarryForward?: string;
  resImmediateDeposit?: string;
  resWriteOff?: string;
  sigManager?: string;
  sigAuditor?: string;
  sigTreasury?: string;
}

export function printDailySettlementVoucher(record: DailySettlementRecord, labels: DailySettlementVoucherPrintLabels = {}): void {
  if (typeof window === 'undefined') return;
  const printWindow = window.open('', '_blank', 'width=750,height=800');
  if (!printWindow) { window.print(); return; }
  printWindow.opener = null;
  const esc = escapeSettlementHtml;
  const intlLocale = labels.locale === 'hi' ? 'hi-IN' : 'en-IN';
  const currency = normalizeSettlementCurrency(record.currency);
  const fmt = (amount: number) => esc(formatPaiseToRupees(amount, intlLocale, currency));
  const isShortage = record.difference < 0;
  const isSurplus = record.difference > 0;
  const resolutionText = record.resolutionAction === 'DEDUCT_SALARY' ? (labels.resDeductSalary ?? 'Shortage scheduled for deduction from manager monthly payroll')
    : record.resolutionAction === 'CARRY_FORWARD' ? (labels.resCarryForward ?? 'Shortage carried forward to tomorrow opening balance')
    : record.resolutionAction === 'IMMEDIATE_DEPOSIT' ? (labels.resImmediateDeposit ?? 'Difference reimbursed on spot at counter')
    : (labels.resWriteOff ?? 'Waived as operational loss');
  const html = `<!DOCTYPE html><html><head><title>${esc(labels.voucherTitle ?? 'Daily Cash Handover Voucher')} - ${esc(record.branchName)} (${esc(record.date)})</title><style>${VOUCHER_CSS}</style></head>
    <body>
      <div class="header"><div><div class="logo">${esc(labels.org ?? 'SMART LIBRARY NETWORK')}</div><div style="font-size:11px;color:#64748b">${esc(labels.subtitle ?? 'Daily Cash Closing & Handover Voucher')}</div></div>
      <div style="text-align:right"><span class="badge" style="background:#dcfce7;color:#15803d">${esc(labels.badge ?? 'DAILY SETTLEMENT')}</span><div style="font-size:12px;font-weight:bold;margin-top:4px">${esc(labels.date ?? 'Date')}: ${esc(formatSettlementDate(record.date, intlLocale))}</div><div style="font-size:10px;color:#64748b">${esc(labels.shift ?? 'Shift')}: ${esc(record.shiftName)}</div></div></div>
      <div class="grid"><div class="box"><div class="box-title">${esc(labels.branchShiftTitle ?? 'Branch & Shift Details')}</div><div style="font-size:13px;font-weight:bold">${esc(record.branchName)}</div><div style="color:#475569">${esc(labels.handedOverBy ?? 'Handed Over By')}: <strong>${esc(record.managerName)}</strong></div>${record.managerNotes ? `<div style="color:#64748b;font-size:10px;margin-top:4px">${esc(labels.notes ?? 'Notes')}: ${esc(record.managerNotes)}</div>` : ''}</div>
      <div class="box"><div class="box-title">${esc(labels.auditStatusTitle ?? 'Audit Status')}</div><div>${esc(labels.status ?? 'Status')}: <strong style="text-transform:uppercase">${esc(record.status.replace(/_/g, ' '))}</strong></div><div>${esc(labels.approvedBy ?? 'Approved By')}: <strong>${esc(record.approvedBy ?? (labels.pendingAudit ?? 'Pending Audit'))}</strong></div>${record.bankReferenceNumber ? `<div>${esc(labels.bankRef ?? 'Bank Ref')}: ${esc(record.bankReferenceNumber)}</div>` : ''}</div></div>
      <table><thead><tr><th>${esc(labels.particularsHeader ?? 'Cash Ledger Particulars')}</th><th style="text-align:right">${esc(labels.amountHeader ?? 'Amount')} (${esc(currency)})</th></tr></thead><tbody>
      <tr><td>${esc(labels.rowOpening ?? 'Opening Petty Cash Balance')}</td><td style="text-align:right;font-family:monospace">${fmt(record.openingCash)}</td></tr>
      <tr><td>${esc(labels.rowCashIn ?? 'Daily Counter Cash Collected')}</td><td style="text-align:right;font-family:monospace">+${fmt(record.cashCollected)}</td></tr>
      <tr><td>${esc(labels.rowUpiIn ?? 'Daily UPI / Digital Collections (Direct to Bank)')}</td><td style="text-align:right;font-family:monospace;color:#4f46e5">${fmt(record.upiCollected)}</td></tr>
      <tr><td>${esc(labels.rowExpenses ?? 'Petty Cash Expenses Paid')}</td><td style="text-align:right;font-family:monospace;color:#b91c1c">-${fmt(record.expensesPaid)}</td></tr>
      <tr style="border-top:2px solid #cbd5e1"><td><strong>${esc(labels.rowExpected ?? 'Expected Drawer Cash')}</strong></td><td style="text-align:right;font-family:monospace;font-weight:bold">${fmt(record.expectedClosingCash)}</td></tr>
      <tr class="highlight-row"><td><strong>${esc(labels.rowActual ?? 'Actual Cash Handed Over to Admin/Bank')}</strong></td><td style="text-align:right;font-family:monospace;font-size:13px;color:#047857">${fmt(record.actualHandoverCash)}</td></tr>
      <tr><td>${esc(labels.rowVariance ?? 'Cash Variance (Discrepancy)')}</td><td style="text-align:right;font-family:monospace;font-weight:bold;color:${isShortage ? '#b91c1c' : isSurplus ? '#047857' : '#64748b'}">${record.difference === 0 ? `${fmt(0)} (${esc(labels.exactMatch ?? 'Exact Match')})` : fmt(record.difference)}</td></tr>
      ${record.resolutionAction ? `<tr style="background:#fff1f2"><td><strong>${esc(labels.resolutionLabel ?? 'Discrepancy Resolution Strategy')}</strong></td><td style="text-align:right;font-weight:bold;color:#9f1239">${esc(resolutionText)}</td></tr>` : ''}
      </tbody></table>
      <div class="footer"><div class="signature-box"><span>${esc(labels.sigManager ?? 'Branch Manager Signature')}</span><br/><small style="color:#64748b">(${esc(record.managerName)})</small></div><div class="signature-box"><span>${esc(labels.sigAuditor ?? 'Admin / Auditor Signature')}</span><br/><small style="color:#64748b">(${esc(labels.sigTreasury ?? 'Smart Library Treasury')})</small></div></div>
      <script>window.onload=function(){window.print();};</script></body></html>`;
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
