'use client';

import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import { resolveRefundMajorAmount } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/AdminFinanceRefundsFormat';
import {
  buildRefundPdfBlob,
  buildWhatsAppLink,
  downloadRefundPdfBlob,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsPdfCore';

export { buildWhatsAppLink };

export interface AdminFinanceRefundsPdfLabels {
  feeTitle?: string;
  depositTitle?: string;
  branchPrefix?: string;
  divisionLabel?: string;
  voucherRefId?: string;
  studentName?: string;
  smartId?: string;
  exitDate?: string;
  currentSession?: string;
  refundStatus?: string;
  disbursementMethod?: string;
  feePaidItem?: string;
  depositHeldItem?: string;
  deductionsAppliedPrefix?: string;
  deductionsDefault?: string;
  deductionsEmptyItem?: string;
  netRefundTotal?: string;
  footer?: string;
  descHeaderLabel?: string;
  amountHeaderLabel?: string;
  signatureLabel?: string;
}

export function downloadRefundVoucherPdf(refund: AdminFinanceRefund, labels?: AdminFinanceRefundsPdfLabels): void {
  const currencyCode = refund.currencyCode ?? 'INR';
  const unit = refund.amountUnit ?? 'major';
  const depositMajor = resolveRefundMajorAmount(refund.depositHeld, currencyCode, unit);
  const deductionMajor = resolveRefundMajorAmount(refund.deductionAmount, currencyCode, unit);
  const netMajor = resolveRefundMajorAmount(refund.netRefund, currencyCode, unit);
  const rExt = refund as AdminFinanceRefund & { paymentId?: string | null; securityDepositId?: string | null };
  const isFeeRefund = Boolean(rExt.paymentId && !rExt.securityDepositId);
  const blob = buildRefundPdfBlob({
    title: isFeeRefund
      ? (labels?.feeTitle ?? 'SMART LIBRARY - FEE REFUND VOUCHER')
      : (labels?.depositTitle ?? 'SMART LIBRARY - SECURITY DEPOSIT REFUND VOUCHER'),
    subtitle: `${labels?.branchPrefix ?? 'Branch'}: ${refund.branchName || '—'} | ${labels?.divisionLabel ?? 'Treasury Clearance Division'}`,
    themeColor: [0.05, 0.4, 0.3],
    descHeaderLabel: labels?.descHeaderLabel,
    amountHeaderLabel: labels?.amountHeaderLabel,
    signatureLabel: labels?.signatureLabel,
    meta: [
      { label: labels?.voucherRefId ?? 'Voucher Ref ID', value: String(refund.id) },
      { label: labels?.studentName ?? 'Student Name', value: refund.studentName },
      { label: labels?.smartId ?? 'Student Smart ID', value: refund.smartId },
      { label: labels?.exitDate ?? 'Exit Clearance Date', value: refund.exitDate ?? (labels?.currentSession ?? 'Current Session') },
      { label: labels?.refundStatus ?? 'Refund Status', value: refund.status.toUpperCase() },
      { label: labels?.disbursementMethod ?? 'Disbursement Method', value: refund.paymentMethod ?? '—' },
    ],
    items: [
      {
        desc: isFeeRefund
          ? (labels?.feePaidItem ?? 'Original Membership Fee Paid')
          : (labels?.depositHeldItem ?? 'Caution / Security Deposit Held on Admission'),
        amount: `${currencyCode} ${depositMajor.toLocaleString('en-IN')}`,
      },
      {
        desc: refund.deductionAmount > 0
          ? `${labels?.deductionsAppliedPrefix ?? 'Deductions'}: ${refund.rejectionReason || (labels?.deductionsDefault ?? 'Applied deduction')}`
          : (labels?.deductionsEmptyItem ?? 'Deductions (Damages / Key / Asset Dues)'),
        amount: deductionMajor > 0 ? `-${currencyCode} ${deductionMajor.toLocaleString('en-IN')}` : `${currencyCode} 0`,
      },
    ],
    totals: { label: labels?.netRefundTotal ?? 'NET REFUND DISBURSED', value: `${currencyCode} ${netMajor.toLocaleString('en-IN')}` },
    footer: labels?.footer ?? 'Clearance Voucher verified by Library Manager. Subject to desk handover & key return audit.',
  });

  downloadRefundPdfBlob(blob, `refund-voucher-${refund.id}.pdf`);
}
