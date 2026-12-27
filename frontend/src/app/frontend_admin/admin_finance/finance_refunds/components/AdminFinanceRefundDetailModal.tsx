'use client';

import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import { formatAdminFinanceApiAmount, formatDate, formatRefundMajorAmount } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/AdminFinanceRefundsFormat';
import { buildRefundDetailPrintHtml } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsPrintHtml';
import { buildRefundNotificationMessage } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsScope';
import {
  buildWhatsAppLink,
  downloadRefundVoucherPdf,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsPdf';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Building2, CheckCircle2, Clock, Download, MessageSquare, Printer, Receipt, RotateCcw, ShieldCheck, User, X, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

interface AdminFinanceRefundDetailModalProps {
  refund: AdminFinanceRefund | null;
  isOpen: boolean;
  onClose: () => void;
  onApprove?: (refund: AdminFinanceRefund) => void;
  onReject?: (refund: AdminFinanceRefund) => void;
  onMarkProcessed?: (refund: AdminFinanceRefund) => void;
  onOpenDisburseModal?: (refund: AdminFinanceRefund) => void;
}

export function AdminFinanceRefundDetailModal({ refund, isOpen, onClose, onApprove, onReject, onMarkProcessed, onOpenDisburseModal }: AdminFinanceRefundDetailModalProps) {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = (k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f);
  if (!isOpen || !refund) return null;

  const handlePrint = () => {
    if (typeof window === 'undefined') return;
    const printWindow = window.open('', '_blank', 'width=750,height=800');
    if (!printWindow) {
      window.print();
      return;
    }
    printWindow.opener = null;
    printWindow.document.open();
    printWindow.document.write(buildRefundDetailPrintHtml(refund, {
      orgTitle: tl('REF_PRINT_ORG', 'SMART LIBRARY NETWORK'),
      feeRefundType: tl('REF_BADGE_FEE', 'Fee Refund'),
      depositRefundType: tl('REF_BADGE_DEPOSIT', 'Security Deposit Refund'),
      voucherBadge: tl('REF_PRINT_BADGE', 'REFUND SETTLEMENT VOUCHER'),
      voucherSuffix: tl('REF_PRINT_SUFFIX', 'Voucher'),
      divisionLabel: tl('REF_PRINT_DIVISION', 'Treasury Settlement Division'),
      branchPrefix: tl('REF_PRINT_BRANCH', 'Branch'),
      refPrefix: tl('REF_PRINT_REF', 'Ref'),
      exitDatePrefix: t('EXIT_DATE'),
      notAvailable: tl('REF_PRINT_NA', 'N/A'),
      studentInfoTitle: tl('REF_PRINT_STUDENT_INFO', 'Student Information'),
      smartIdPrefix: t('SMART_ID'),
      settlementTitle: tl('REF_PRINT_SETTLEMENT_INFO', 'Settlement & Banking Details'),
      receiptNoPrefix: tl('REF_PRINT_RECEIPT_NO', 'Receipt No'),
      utrPrefix: tl('REF_PRINT_UTR', 'Transaction UTR'),
      methodPrefix: tl('REF_PRINT_METHOD', 'Method'),
      statusPrefix: t('STATUS'),
      settledDatePrefix: tl('REF_PRINT_SETTLED_DATE', 'Settled Date'),
      itemHeader: tl('REF_PRINT_ITEM_COL', 'Item Description'),
      amountHeader: tl('REF_PRINT_AMOUNT_COL', 'Amount'),
      feePaidItem: tl('REF_PRINT_FEE_PAID', 'Original Membership Fee Paid'),
      depositHeldItem: tl('REF_PRINT_DEPOSIT_HELD', 'Initial Security Deposit Held'),
      deductionsItem: tl('REF_PRINT_DEDUCTIONS', 'Deductions (Damages / Key replacement / Dues)'),
      reasonPrefix: tl('REF_PRINT_REASON', 'Reason'),
      netRefundLabel: tl('REF_PRINT_NET_LABEL', 'NET REFUND DISBURSED'),
      footerVerified: tl('REF_PRINT_FOOTER', 'Verified by Smart Library Branch Accounts'),
      authorizedSignature: tl('REF_PRINT_SIGNATURE', 'Authorized Signature'),
    }));
    printWindow.document.close();
  };

  const handleSendNotification = () => {
    const cleanPhoneDigits = (refund.studentPhone ?? '').replace(/\D/g, '');
    if (cleanPhoneDigits.length < 7) { toast.error(tl('REF_WA_MISSING_PHONE', 'Student phone number is missing. Cannot open WhatsApp without a valid recipient.'), { id: 'refund-detail-whatsapp-missing-phone' }); return; }
    const waMsg = buildRefundNotificationMessage(refund, true);
    const popup = window.open(buildWhatsAppLink(refund.studentPhone, waMsg), '_blank', 'noopener,noreferrer');
    if (!popup) { toast.error(tl('REF_WA_BLOCKED', 'Popup was blocked by the browser. Please allow popups to open WhatsApp.'), { id: 'refund-detail-whatsapp-blocked' }); return; }
    popup.opener = null;
    if (refund.studentPhone) recordAdminManualWhatsappDispatch({ recipientPhone: refund.studentPhone, messageContent: waMsg, messageType: 'refund', branchId: refund.branchId });
    toast.success(tl('REF_WA_OPENED', `WhatsApp draft opened for ${refund.studentName}`, { name: refund.studentName }), { id: 'refund-detail-whatsapp-sent' });
  };

  const handleDownloadPdf = () => {
    downloadRefundVoucherPdf(refund, {
      feeTitle: tl('REF_PDF_FEE_TITLE', 'SMART LIBRARY - FEE REFUND VOUCHER'),
      depositTitle: tl('REF_PDF_DEPOSIT_TITLE', 'SMART LIBRARY - SECURITY DEPOSIT REFUND VOUCHER'),
      divisionLabel: tl('REF_PDF_DIVISION', 'Treasury Clearance Division'),
      voucherRefId: tl('REF_PDF_VOUCHER_REF', 'Voucher Ref ID'),
      exitDate: tl('REF_PDF_EXIT_DATE', 'Exit Clearance Date'),
      currentSession: tl('REF_PDF_CURRENT_SESSION', 'Current Session'),
      refundStatus: tl('REF_PDF_STATUS', 'Refund Status'),
      disbursementMethod: tl('REF_PDF_METHOD', 'Disbursement Method'),
      deductionsAppliedPrefix: tl('REF_PDF_DEDUCTIONS_PREFIX', 'Deductions'),
      deductionsDefault: tl('REF_PDF_DEDUCTION_DEFAULT', 'Applied deduction'),
      footer: tl('REF_PDF_FOOTER', 'Clearance Voucher verified by Library Manager. Subject to desk handover & key return audit.'),
      descHeaderLabel: tl('REF_PDF_DESC_HEADER', 'DESCRIPTION / PARTICULARS'),
      amountHeaderLabel: tl('REF_PDF_AMOUNT_HEADER', 'AMOUNT'),
      signatureLabel: tl('REF_PDF_SIGNATURE', 'Authorized Accounts Officer'),
    });
    toast.success(tl('REF_PDF_DETAIL_TOAST', `Downloaded Security Deposit Refund Voucher PDF (${refund.id})`, { id: refund.id }), { id: 'refund-detail-pdf-downloaded' });
  };

  const formattedDeposit = formatAdminFinanceApiAmount(refund.depositHeld, refund.currencyCode ?? 'INR', refund.amountUnit ?? 'major');
  const formattedDeduction = formatAdminFinanceApiAmount(refund.deductionAmount, refund.currencyCode ?? 'INR', refund.amountUnit ?? 'major');
  const formattedNet = formatAdminFinanceApiAmount(refund.netRefund, refund.currencyCode ?? 'INR', refund.amountUnit ?? 'major');

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog p-0">
        <div className="bg-primary px-6 py-5 text-on-primary">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-card px-2 py-0.5 text-xs font-semibold text-primary-text">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {((refund as typeof refund & { paymentId?: string | null; securityDepositId?: string | null }).paymentId && !(refund as typeof refund & { securityDepositId?: string | null }).securityDepositId) ? tl('REF_BADGE_FEE', 'Fee Refund') : tl('REF_BADGE_DEPOSIT', 'Security Deposit Refund')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-primary">
                  <Building2 className="h-3 w-3" aria-hidden="true" />
                  {refund.branchName || '—'}
                </span>
              </div>
              <DialogTitle className="text-xl font-bold tracking-tight text-on-primary">
                {((refund as typeof refund & { paymentId?: string | null; securityDepositId?: string | null }).paymentId && !(refund as typeof refund & { securityDepositId?: string | null }).securityDepositId) ? tl('REF_TITLE_FEE', 'Fee Refund Claim') : tl('REF_TITLE_DEPOSIT', 'Deposit Refund Claim')}
              </DialogTitle>
              <p className="text-xs opacity-90">
                {tl('REF_CLAIM_ID', 'Claim ID')}: <span className="font-mono font-bold">{refund.id}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 text-on-primary hover:opacity-80 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-primary"
              aria-label={tl('REF_CLOSE_DIALOG', 'Close dialog')}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between rounded-xl bg-surface-highlight border border-border px-4 py-3">
            <div className="flex items-center gap-2.5">
              {refund.status === 'processed' ? (
                <CheckCircle2 className="h-5 w-5 text-info-text shrink-0" aria-hidden="true" />
              ) : refund.status === 'approved' ? (
                <CheckCircle2 className="h-5 w-5 text-success-text shrink-0" aria-hidden="true" />
              ) : refund.status === 'rejected' ? (
                <XCircle className="h-5 w-5 text-danger-text shrink-0" aria-hidden="true" />
              ) : (
                <Clock className="h-5 w-5 text-warning-text shrink-0" aria-hidden="true" />
              )}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-text-primary">
                  {t('STATUS')}: {refund.status}
                </p>
                <p className="text-xs text-text-secondary">
                  {t('EXIT_DATE')}: {refund.exitDate ? formatDate(refund.exitDate) : tl('REF_NOT_SPECIFIED', 'Not specified')}
                </p>
              </div>
            </div>
            <div className="text-end">
              <span className="text-xs text-text-secondary block">{t('NET_REFUND')}</span>
              <span className="text-xl font-extrabold text-success-text tabular-nums">{formattedNet}</span>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">{tl('REF_MEMBER_HEADING', 'Student & Member Details')}</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-text-secondary flex items-center gap-1">
                  <User className="h-3 w-3" aria-hidden="true" /> {tl('REF_STUDENT_NAME', 'Student Name')}
                </span>
                <span className="font-semibold text-text-primary mt-0.5 block">{refund.studentName}</span>
              </div>
              <div>
                <span className="text-text-secondary block">{t('SMART_ID')}</span>
                <span className="font-mono font-medium text-text-primary mt-0.5 block">{refund.smartId}</span>
              </div>
              <div>
                <span className="text-text-secondary block">{tl('REF_BRANCH_LABEL', 'Allotted Branch')}</span>
                <span className="font-medium text-text-primary mt-0.5 block">{refund.branchName || '—'}</span>
              </div>
              <div>
                <span className="text-text-secondary block">{tl('REF_PAYMENT_METHOD', 'Payment Method')}</span>
                <span className="font-medium text-text-primary mt-0.5 block">{refund.paymentMethod ?? '—'}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">{tl('REF_BREAKDOWN_HEADING', 'Deposit & Deduction Breakdown')}</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-border">
                <span className="text-text-secondary">{tl('REF_INITIAL_DEPOSIT', 'Initial Security Deposit')}:</span>
                <span className="font-semibold text-text-primary tabular-nums">{formattedDeposit}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-border">
                <span className="text-text-secondary">{tl('REF_DEDUCTION_LABEL', 'Deduction (Damages/Dues)')}:</span>
                <span className={`font-semibold tabular-nums ${refund.deductionAmount > 0 ? 'text-danger-text' : 'text-text-secondary'}`}>
                  {refund.deductionAmount > 0 ? `-${formattedDeduction}` : formatRefundMajorAmount(0, refund.currencyCode ?? 'INR')}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1 font-bold text-sm">
                <span className="text-text-primary">{tl('REF_NET_AMOUNT', 'Net Refund Amount')}:</span>
                <span className="text-success-text tabular-nums">{formattedNet}</span>
              </div>
            </div>
          </div>

          {refund.status === 'processed' && (
            <div className="rounded-xl border border-success bg-success-bg p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-success-text flex items-center gap-1.5">
                  <Receipt className="h-4 w-4 text-success-text" aria-hidden="true" />
                  {tl('REF_PAYOUT_RECEIPT', 'Official Payout Receipt Issued')}
                </span>
                <span className="font-mono text-xs font-bold text-success-text">
                  {refund.receiptNumber ?? `RCT-REF-${new Date().getFullYear()}-${refund.id}`}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div>
                  <span className="text-text-secondary block">{tl('REF_UTR_REF_LABEL', 'Transaction UTR / Ref No')}</span>
                  <span className="font-mono font-bold text-primary-text">
                    {refund.transactionUtr ?? '—'}
                  </span>
                </div>
                <div>
                  <span className="text-text-secondary block">{tl('REF_CHANNEL_LABEL', 'Disbursement Channel')}</span>
                  <span className="font-medium text-text-primary">
                    {refund.paymentMethod ?? '—'}
                  </span>
                </div>
                {refund.beneficiaryAccount && (
                  <div className="col-span-2">
                    <span className="text-text-secondary block">{tl('REF_BENEFICIARY_LABEL', 'Beneficiary Account / UPI')}</span>
                    <span className="font-mono font-medium text-text-primary">{refund.beneficiaryAccount}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {refund.rejectionReason && (
            <div className="rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text">
              <p className="font-bold">{tl('REF_REJECTION_REASON', 'Rejection Reason')}:</p>
              <p className="mt-0.5">{refund.rejectionReason}</p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-highlight px-6 py-4">
          <button type="button" data-testid="admin_finance_refunds-detail-close" onClick={onClose} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors">
            {tl('REF_CLOSE_BTN', 'Close')}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            {refund.status === 'pending' && onApprove && (
              <button type="button" onClick={() => { onApprove(refund); onClose(); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-success text-on-success px-3.5 py-2 text-xs font-semibold shadow-card hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-opacity">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {tl('REF_APPROVE_BTN', 'Approve Refund')}
              </button>
            )}
            {refund.status === 'pending' && onReject && (
              <button type="button" onClick={() => { onReject(refund); onClose(); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90 px-3.5 py-2 text-xs font-semibold shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-opacity">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {tl('REF_REJECT_BTN', 'Reject')}
              </button>
            )}
            {refund.status === 'approved' && (
              <button type="button" onClick={() => { if (onOpenDisburseModal) { onOpenDisburseModal(refund); onClose(); } else if (onMarkProcessed) { onMarkProcessed(refund); onClose(); } }} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-info text-on-info hover:opacity-90 px-3.5 py-2 text-xs font-semibold shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-opacity" title={tl('REF_DISBURSE_UTR_TITLE', 'Record transaction UTR and issue refund receipt')}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tl('REF_DISBURSE_UTR_BTN', 'Disburse & Enter UTR')}</span>
              </button>
            )}
            <button type="button" data-testid="admin_finance_refunds-detail-notify" onClick={handleSendNotification} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-info bg-info-bg px-3.5 py-2 text-xs font-semibold text-info-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-opacity" title={tl('REF_NOTIFY_TITLE', 'Send WhatsApp/SMS update to student')}>
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              {tl('REF_NOTIFY_BTN', 'Notify Student')}
            </button>
            <button type="button" data-testid="admin_finance_refunds-detail-pdf" onClick={handleDownloadPdf} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success bg-success-bg px-3.5 py-2 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-opacity" title={tl('REF_PDF_BTN_TITLE', 'Download Refund Voucher PDF')}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {tl('REF_DOWNLOAD_PDF', 'Download PDF')}
            </button>
            <button type="button" data-testid="admin_finance_refunds-detail-print" onClick={handlePrint} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-card hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-opacity">
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              {tl('REF_PRINT_VOUCHER', 'Print Voucher')}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export default AdminFinanceRefundDetailModal;
