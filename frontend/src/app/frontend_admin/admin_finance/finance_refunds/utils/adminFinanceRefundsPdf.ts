'use client';

import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import { resolveRefundMajorAmount } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/AdminFinanceRefundsFormat';
import {
  buildRefundPdfBlob,
  buildWhatsAppLink,
  downloadRefundPdfBlob,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsPdfCore';

export { buildWhatsAppLink };

export function downloadRefundVoucherPdf(refund: AdminFinanceRefund): void {
  const currencyCode = refund.currencyCode ?? 'INR';
  const unit = refund.amountUnit ?? 'major';
  const depositMajor = resolveRefundMajorAmount(refund.depositHeld, currencyCode, unit);
  const deductionMajor = resolveRefundMajorAmount(refund.deductionAmount, currencyCode, unit);
  const netMajor = resolveRefundMajorAmount(refund.netRefund, currencyCode, unit);
  const blob = buildRefundPdfBlob({
    title: 'SMART LIBRARY - SECURITY DEPOSIT REFUND VOUCHER',
    subtitle: `Branch: ${refund.branchName || '—'} | Treasury Clearance Division`,
    themeColor: [0.05, 0.4, 0.3],
    meta: [
      { label: 'Voucher Ref ID', value: String(refund.id) },
      { label: 'Student Name', value: refund.studentName },
      { label: 'Student Smart ID', value: refund.smartId },
      { label: 'Exit Clearance Date', value: refund.exitDate ?? 'Current Session' },
      { label: 'Refund Status', value: refund.status.toUpperCase() },
      { label: 'Disbursement Method', value: refund.paymentMethod ?? '—' },
    ],
    items: [
      { desc: 'Caution / Security Deposit Held on Admission', amount: `${currencyCode} ${depositMajor.toLocaleString('en-IN')}` },
      {
        desc: refund.deductionAmount > 0
          ? `Deductions (Damages/Dues): ${refund.rejectionReason ?? 'Key/Book/Asset recovery'}`
          : 'Deductions (Damages / Key / Asset Dues)',
        amount: deductionMajor > 0 ? `-${currencyCode} ${deductionMajor.toLocaleString('en-IN')}` : `${currencyCode} 0`,
      },
    ],
    totals: { label: 'NET REFUND DISBURSED', value: `${currencyCode} ${netMajor.toLocaleString('en-IN')}` },
    footer: 'Clearance Voucher verified by Library Manager. Subject to desk handover & key return audit.',
  });

  downloadRefundPdfBlob(blob, `refund-voucher-${refund.id}.pdf`);
}
