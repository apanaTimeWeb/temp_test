import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import {
  formatDate,
  formatRefundMajorAmount,
  resolveRefundMajorAmount,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/AdminFinanceRefundsFormat';
import { escapeRefundHtml } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsScope';

const REFUND_PRINT_CSS = `
  @page { size: A5 landscape; margin: 10mm; }
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 15px; font-size: 12px; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #059669; padding-bottom: 8px; margin-bottom: 12px; }
  .logo { font-size: 16px; font-weight: 800; color: #047857; text-transform: uppercase; }
  .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; text-transform: uppercase; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 15px; }
  .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; }
  .box-title { font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase; margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
  th { background: #047857; color: #fff; padding: 6px; text-align: left; font-size: 11px; }
  td { padding: 6px; border-bottom: 1px solid #e2e8f0; font-size: 11px; }
  .net-box { background: #ecfdf5; border: 2px solid #059669; border-radius: 6px; padding: 10px; text-align: right; margin-bottom: 15px; }
  .footer { border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; }
`;

export interface AdminFinanceRefundsPrintLabels {
  orgTitle?: string;
  feeRefundType?: string;
  depositRefundType?: string;
  voucherBadge?: string;
  voucherSuffix?: string;
  divisionLabel?: string;
  branchPrefix?: string;
  refPrefix?: string;
  exitDatePrefix?: string;
  notAvailable?: string;
  studentInfoTitle?: string;
  smartIdPrefix?: string;
  settlementTitle?: string;
  receiptNoPrefix?: string;
  utrPrefix?: string;
  methodPrefix?: string;
  statusPrefix?: string;
  settledDatePrefix?: string;
  itemHeader?: string;
  amountHeader?: string;
  feePaidItem?: string;
  depositHeldItem?: string;
  deductionsItem?: string;
  reasonPrefix?: string;
  netRefundLabel?: string;
  footerVerified?: string;
  authorizedSignature?: string;
}

export function buildRefundDetailPrintHtml(refund: AdminFinanceRefund, labels?: AdminFinanceRefundsPrintLabels): string {
  const esc = escapeRefundHtml;
  const settledDate = refund.disbursedAt || refund.processedDate;
  const currencyCode = refund.currencyCode ?? 'INR';
  const unit = refund.amountUnit ?? 'major';
  const depositMajor = resolveRefundMajorAmount(refund.depositHeld, currencyCode, unit);
  const deductionMajor = resolveRefundMajorAmount(refund.deductionAmount, currencyCode, unit);
  const netMajor = resolveRefundMajorAmount(refund.netRefund, currencyCode, unit);
  const rExt = refund as AdminFinanceRefund & { paymentId?: string | null; securityDepositId?: string | null };
  const isFeeRefund = Boolean(rExt.paymentId && !rExt.securityDepositId);
  const refundTypeLabel = isFeeRefund ? (labels?.feeRefundType ?? 'Fee Refund') : (labels?.depositRefundType ?? 'Security Deposit Refund');
  return `
    <!DOCTYPE html><html><head><title>${esc(refundTypeLabel)} ${esc(labels?.voucherSuffix ?? 'Voucher')} - ${esc(refund.id)}</title><style>${REFUND_PRINT_CSS}</style></head>
      <body>
        <div class="header">
          <div>
            <div class="logo">${esc(labels?.orgTitle ?? 'SMART LIBRARY NETWORK')}</div>
            <div style="font-size: 11px; color: #64748b;">${esc(labels?.divisionLabel ?? 'Treasury Settlement Division')} · ${esc(refundTypeLabel)} · ${esc(labels?.branchPrefix ?? 'Branch')}: ${esc(refund.branchName || '—')}</div>
          </div>
          <div style="text-align: right;">
            <span class="badge" style="background:#dcfce7; color:#15803d;">${esc(labels?.voucherBadge ?? 'REFUND SETTLEMENT VOUCHER')}</span>
            <div style="font-size: 12px; font-weight: bold; margin-top: 4px;">${esc(labels?.refPrefix ?? 'Ref')}: ${esc(refund.id)}</div>
            <div style="font-size: 10px; color: #64748b;">${esc(labels?.exitDatePrefix ?? 'Exit Date')}: ${refund.exitDate ? esc(formatDate(refund.exitDate)) : esc(labels?.notAvailable ?? 'N/A')}</div>
          </div>
        </div>
        <div class="grid">
          <div class="box">
            <div class="box-title">${esc(labels?.studentInfoTitle ?? 'Student Information')}</div>
            <div style="font-size: 13px; font-weight: bold;">${esc(refund.studentName)}</div>
            <div style="color: #475569;">${esc(labels?.smartIdPrefix ?? 'Smart ID')}: <strong>${esc(refund.smartId)}</strong></div>
            <div style="color: #475569;">${esc(labels?.branchPrefix ?? 'Branch')}: ${esc(refund.branchName || '—')}</div>
          </div>
          <div class="box">
            <div class="box-title">${esc(labels?.settlementTitle ?? 'Settlement & Banking Details')}</div>
            <div>${esc(labels?.receiptNoPrefix ?? 'Receipt No')}: <strong>${esc(refund.receiptNumber || '—')}</strong></div>
            <div>${esc(labels?.utrPrefix ?? 'Transaction UTR')}: <strong style="font-family: monospace; color: #4338ca;">${esc(refund.transactionUtr ?? '—')}</strong></div>
            <div>${esc(labels?.methodPrefix ?? 'Method')}: <strong>${esc(refund.paymentMethod ?? '—')}</strong></div>
            <div>${esc(labels?.statusPrefix ?? 'Status')}: <strong style="text-transform: uppercase;">${esc(refund.status)}</strong></div>
            ${settledDate ? `<div>${esc(labels?.settledDatePrefix ?? 'Settled Date')}: ${esc(formatDate(settledDate))}</div>` : ''}
          </div>
        </div>
        <table>
          <thead><tr><th>${esc(labels?.itemHeader ?? 'Item Description')}</th><th style="text-align: right;">${esc(labels?.amountHeader ?? 'Amount')} (${esc(currencyCode)})</th></tr></thead>
          <tbody>
            <tr><td>${esc(isFeeRefund ? (labels?.feePaidItem ?? 'Original Membership Fee Paid') : (labels?.depositHeldItem ?? 'Initial Security Deposit Held'))}</td><td style="text-align: right; font-weight: bold;">${esc(formatRefundMajorAmount(depositMajor, currencyCode))}</td></tr>
            <tr><td>${esc(labels?.deductionsItem ?? 'Deductions (Damages / Key replacement / Dues)')}</td><td style="text-align: right; color: ${deductionMajor > 0 ? '#b91c1c' : '#64748b'};">${deductionMajor > 0 ? `-${esc(formatRefundMajorAmount(deductionMajor, currencyCode))}` : esc(formatRefundMajorAmount(0, currencyCode))}</td></tr>
            ${refund.rejectionReason ? `<tr><td colspan="2" style="color:#b91c1c;"><strong>${esc(labels?.reasonPrefix ?? 'Reason')}:</strong> ${esc(refund.rejectionReason)}</td></tr>` : ''}
          </tbody>
        </table>
        <div class="net-box">
          <span style="font-size: 12px; color: #065f46; font-weight: bold;">${esc(labels?.netRefundLabel ?? 'NET REFUND DISBURSED')}: </span>
          <span style="font-size: 18px; font-weight: 800; color: #047857;">${esc(formatRefundMajorAmount(netMajor, currencyCode))}</span>
        </div>
        <div class="footer"><span>${esc(labels?.footerVerified ?? 'Verified by Smart Library Branch Accounts')}</span><span>${esc(labels?.authorizedSignature ?? 'Authorized Signature')}: ____________________</span></div>
        <script>window.onload = function() { window.print(); };</script>
      </body></html>
  `;
}
