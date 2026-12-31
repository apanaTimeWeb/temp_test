'use client';

import type { AdminFinancePayment } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsComponentTypes';
import {
  buildPaymentThermalReceiptHtml,
  openFinanceMailtoClient,
} from '@/app/frontend_admin/admin_finance/finance_payments/utils/adminFinancePaymentsSpreadsheetAndReceipt';
import { formatAdminFinanceApiAmount, formatDate } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsFormat';
import { formatAdminFinancePaymentsInr } from '@/app/frontend_admin/admin_finance/finance_payments/utils/formatAdminFinancePaymentsInr';
import {
  buildWhatsAppLink,
  downloadPaymentReceiptPdf,
} from '@/app/frontend_admin/admin_finance/finance_payments/utils/adminFinancePaymentsPdf';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Building2, Calendar, CheckCircle2, CreditCard, Download, FileCheck, Hash, Mail, Printer, Share2, ShieldCheck, User, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

interface AdminFinancePaymentReceiptModalProps {
  payment: AdminFinancePayment | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AdminFinancePaymentReceiptModal({ payment, isOpen, onClose }: AdminFinancePaymentReceiptModalProps) {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = (key: string, fallback: string, values?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback);
  if (!isOpen || !payment) return null;

  const currencyCode = payment.currencyCode ?? 'INR';
  const amountUnit = payment.amountUnit ?? 'major';
  const formattedAmount = formatAdminFinanceApiAmount(payment.amount + (payment.lateFee ?? 0), currencyCode, amountUnit);

  const handlePrint = () => {
    if (typeof window === 'undefined') return;
    const printWindow = window.open('', '_blank', 'width=420,height=600');
    if (!printWindow) {
      window.print();
      return;
    }
    printWindow.opener = null;
    printWindow.document.open();
    printWindow.document.write(buildPaymentThermalReceiptHtml(payment));
    printWindow.document.close();
  };

  const handleShareWhatsApp = () => {
    const lateFeeVal = payment.lateFee ?? 0;
    const baseLine = lateFeeVal > 0 ? `Base Fee: ${formatAdminFinanceApiAmount(payment.amount, currencyCode, amountUnit)}\nLate Fee: ${formatAdminFinanceApiAmount(lateFeeVal, currencyCode, amountUnit)}\n` : '';
    const text =
      `*SMART LIBRARY - PAYMENT RECEIPT*\n` +
      `---------------------------------\n` +
      `Receipt No: ${payment.receiptNumber}\n` +
      `Date: ${formatDate(payment.date)}\n` +
      `Student Name: ${payment.studentName}\n` +
      `Smart ID: ${payment.smartId}\n` +
      `Branch: ${payment.branch || '—'}\n` +
      `---------------------------------\n` +
      baseLine +
      `Total Paid: ${formattedAmount}\n` +
      `Mode: ${payment.mode.toUpperCase()}\n` +
      (payment.txnId ? `Txn ID: ${payment.txnId}\n` : '') +
      `Status: Verified & Confirmed\n` +
      `Received By: ${payment.receivedBy}\n` +
      `---------------------------------\n` +
      `Thank you for studying with us!`;
    const waUrl = buildWhatsAppLink(payment.studentPhone, text);
    const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    if (payment.studentPhone) recordAdminManualWhatsappDispatch({ recipientPhone: payment.studentPhone, messageContent: text, messageType: 'fee_receipt' });
  };

  const handleEmailReceipt = () => {
    if (!payment.studentEmail) {
      toast.error(t('EMAIL_MISSING'), { id: 'admin-finance-payments-email-missing' });
      return;
    }
    const email = payment.studentEmail;
    const subject = `Fee Payment Receipt ${payment.receiptNumber} - Smart Library`;
    const body = `Dear ${payment.studentName},\n\nThank you for your fee payment to Smart Library. Below is your official receipt summary:\n\nReceipt No: ${payment.receiptNumber}\nDate: ${formatDate(payment.date)}\nTotal Paid: ${formattedAmount}\nMode: ${payment.mode.toUpperCase()}\nSmart ID: ${payment.smartId}\nBranch: ${payment.branch || '—'}\nStatus: Paid & Verified\n\nThank you for choosing Smart Library!`;
    openFinanceMailtoClient(email, subject, body);
  };

  const handleDownloadPdf = () => {
    downloadPaymentReceiptPdf(payment);
    toast.success(tl('RCT_PDF_DOWNLOADED', `Downloaded Payment Receipt PDF (${payment.receiptNumber})`, { number: payment.receiptNumber }), { id: 'admin-finance-receipt-pdf' });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog p-0">
        <div className="bg-primary px-6 py-5 text-on-primary">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-card px-2 py-0.5 text-xs font-semibold text-primary-text">
                  <FileCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {tl('RCT_BADGE', 'Official Receipt')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-primary">
                  <Building2 className="h-3 w-3" aria-hidden="true" />
                  {payment.branch || '—'}
                </span>
              </div>
              <DialogTitle className="text-xl font-bold tracking-tight text-on-primary">{tl('RCT_TITLE', 'Smart Library Receipt')}</DialogTitle>
              <p className="text-xs opacity-90">
                {tl('RCT_REF_LABEL', 'Receipt Ref')}: <span className="font-mono font-bold">{payment.receiptNumber}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 text-on-primary hover:opacity-80 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-primary"
              aria-label={tl('CLOSE_DIALOG', 'Close dialog')}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between rounded-xl bg-success-bg border border-success px-4 py-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-success-text shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-success-text">{tl('RCT_CONFIRMED', 'Payment Confirmed & Verified')}</p>
                <p className="text-xs text-text-secondary">{formatDate(payment.date)}</p>
              </div>
            </div>
            <span className="text-xl font-extrabold text-success-text tabular-nums">{formattedAmount}</span>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-success-bg border border-success px-3.5 py-2 text-xs text-success-text">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>{tl('RCT_AUTO_ALERT_TITLE', 'Manual Re-Share')}:</strong> {tl('RCT_AUTO_ALERT_DESC', 'Actions below open WhatsApp Web or your default Email client to re-share this receipt (Zero API Cost).')}
            </span>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">{tl('RCT_MEMBER_HEADING', 'Student & Member Details')}</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-text-secondary flex items-center gap-1"><User className="h-3 w-3" aria-hidden="true" /> {tl('STUDENT_NAME_LABEL', 'Student Name')}</span>
                <span className="font-semibold text-text-primary mt-0.5 block">{payment.studentName}</span>
              </div>
              <div>
                <span className="text-text-secondary flex items-center gap-1"><Hash className="h-3 w-3" aria-hidden="true" /> {t('SMART_ID')}</span>
                <span className="font-mono font-medium text-text-primary mt-0.5 block">{payment.smartId}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">{tl('RCT_BREAKDOWN_HEADING', 'Transaction Breakdown')}</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-text-secondary flex items-center gap-1"><CreditCard className="h-3 w-3" aria-hidden="true" /> {tl('PAY_MODE_LABEL', 'Payment Mode')}</span>
                <span className="inline-flex mt-1 items-center gap-1 rounded-md bg-surface-highlight px-2 py-0.5 text-xs font-bold uppercase text-primary-text">
                  {payment.mode}
                </span>
              </div>
              <div>
                <span className="text-text-secondary flex items-center gap-1"><Calendar className="h-3 w-3" aria-hidden="true" /> {tl('RCT_TXN_REFERENCE', 'Txn Reference')}</span>
                <span className="font-mono text-text-primary mt-1 block truncate" title={payment.txnId ?? 'N/A'}>
                  {payment.txnId ?? tl('RCT_CASH_POS', 'Cash/POS Counter')}
                </span>
              </div>
              <div>
                <span className="text-text-secondary block">{tl('RCT_LATE_FEE_COMPONENT', 'Late Fee Component')}</span>
                <span className="font-medium text-text-secondary mt-0.5 block tabular-nums">
                  {payment.lateFee && payment.lateFee > 0
                    ? formatAdminFinanceApiAmount(payment.lateFee, currencyCode, amountUnit)
                    : `${formatAdminFinancePaymentsInr(0, 0, currencyCode)} (${t('NONE')})`}
                </span>
              </div>
              <div>
                <span className="text-text-secondary block">{tl('RCT_COLLECTOR', 'Authorized Collector')}</span>
                <span className="font-medium text-text-secondary mt-0.5 block">{payment.receivedBy}</span>
              </div>
              {payment.remark && (
                <div className="col-span-2">
                  <span className="text-text-secondary block">{tl('PAY_REMARK_LABEL', 'Remark')}</span>
                  <span className="font-medium text-text-primary mt-0.5 block break-words">{payment.remark}</span>
                </div>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-text-secondary">
            {tl('RCT_FOOTER_NOTE', 'This is an electronically generated receipt verified by Smart Library Treasury. No signature required.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-highlight px-6 py-4">
          <button
            type="button"
            data-testid="admin_finance_payments-receipt-close"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {tl('CLOSE_BTN', 'Close')}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="admin_finance_payments-receipt-email"
              onClick={handleEmailReceipt}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-info bg-info-bg px-3.5 py-2 text-xs font-semibold text-info-text hover:opacity-90 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              title={tl('RCT_EMAIL_TITLE', 'Send receipt via default email client (Zero API Cost)')}
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {tl('EMAIL_RECEIPT_BTN', 'Email Receipt (Free Client)')}
            </button>
            <button
              type="button"
              data-testid="admin_finance_payments-receipt-whatsapp"
              onClick={handleShareWhatsApp}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success bg-success-bg px-3.5 py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              title={tl('RCT_WA_TITLE', 'Share or resend receipt via WhatsApp Web (Zero API Cost)')}
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              {tl('SHARE_WHATSAPP_BTN', 'Share WhatsApp (Free Web)')}
            </button>
            <button
              type="button"
              data-testid="admin_finance_payments-receipt-pdf"
              onClick={handleDownloadPdf}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success bg-success-bg text-success-text hover:opacity-90 px-3.5 py-2 text-xs font-semibold shadow-card motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              title={tl('RCT_PDF_TITLE', 'Download Receipt PDF')}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {tl('DOWNLOAD_PDF_BTN', 'Download PDF')}
            </button>
            <button
              type="button"
              data-testid="admin_finance_payments-receipt-print"
              onClick={handlePrint}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              {tl('RCT_PRINT_BTN', 'Print Receipt (80mm)')}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
