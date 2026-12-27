'use client';

import type { ReferralPayoutVoucher } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { buildReferralVoucherPrintHtml } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsPrintHtml';
import { formatAdminFinanceReferralsInr } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/formatAdminFinanceReferralsInr';
import { buildWhatsAppLink } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsWhatsapp';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { getCurrentUser } from '@/lib/auth';
import { Printer, Receipt, Share2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

interface AdminFinanceReferralPayoutVoucherModalProps {
  voucher: ReferralPayoutVoucher | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AdminFinanceReferralPayoutVoucherModal({
  voucher,
  isOpen,
  onClose,
}: AdminFinanceReferralPayoutVoucherModalProps) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');
  const tl = (k: string, f: string) => (typeof t.has === 'function' && t.has(k) ? t(k) : f);
  if (!isOpen || !voucher) return null;

  const ccy = voucher.currency ?? 'INR';
  const fractionDigits = (() => {
    try {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: ccy }).resolvedOptions().maximumFractionDigits ?? 2;
    } catch {
      return 2;
    }
  })();
  const amountMajor = voucher.amountMinor / 10 ** fractionDigits;

  const authUser = getCurrentUser('admin');
  const libraryName =
    (typeof authUser?.libraryName === 'string' && authUser.libraryName.trim()) ||
    tl('VOUCHER_DEFAULT_LIBRARY', 'Library');

  const handlePrint = () => {
    if (typeof window === 'undefined') return;
    const printWindow = window.open('', '_blank', 'width=750,height=800');
    if (!printWindow) {
      window.print();
      return;
    }
    printWindow.opener = null;
    printWindow.document.open();
    printWindow.document.write(buildReferralVoucherPrintHtml(voucher, amountMajor, libraryName));
    printWindow.document.close();
  };

  const handleShareWhatsApp = () => {
    const cleanPhoneDigits = (voucher.studentPhone ?? '').replace(/\D/g, '');
    if (cleanPhoneDigits.length < 7) {
      toast.error(tl('VOUCHER_WA_MISSING_PHONE', 'Student phone number is missing. Cannot share voucher via WhatsApp without a valid recipient.'), { id: 'admin-referral-voucher-wa-missing-phone' });
      return;
    }
    const text =
      `*${libraryName.toUpperCase()} - REFERRAL BONUS CLEARANCE VOUCHER*\n` +
      `---------------------------------\n` +
      `Voucher No: ${voucher.voucherId}\n` +
      `Student: ${voucher.studentName} (${voucher.smartId})\n` +
      `Branch: ${voucher.branch}\n` +
      `*Disbursed Amount: ${formatAdminFinanceReferralsInr(amountMajor, fractionDigits, ccy)}*\n` +
      `Disbursement Mode: ${voucher.mode === 'fee_adjustment' ? 'Fee Credit Note (apply manually on next fee receipt): ' + (voucher.invoiceCreditNote || '') : 'Direct Transfer (UTR: ' + (voucher.utrReference || 'Cash') + ')'}\n` +
      `Date: ${voucher.disbursedAt}\n` +
      `Remarks: ${voucher.notes}\n` +
      `---------------------------------\n` +
      `Thank you for referring students to ${libraryName}!`;
    const waUrl = buildWhatsAppLink(voucher.studentPhone, text);
    const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!popup) {
      toast.error(tl('VOUCHER_WA_BLOCKED', 'Popup was blocked by the browser. Please allow popups to open WhatsApp.'), { id: 'admin-referral-voucher-wa-blocked' });
      return;
    }
    popup.opener = null;
    if (voucher.studentPhone) {
      recordAdminManualWhatsappDispatch({ recipientPhone: voucher.studentPhone, messageContent: text, messageType: 'referral' });
    }
    toast.success(tl('VOUCHER_WA_OPENED', 'WhatsApp draft opened. Please review and send manually to the student.'), { id: 'admin-referral-voucher-wa-opened' });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog p-0">
        <div className="bg-primary px-6 py-5 text-on-primary">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-card px-2 py-0.5 text-xs font-semibold text-primary-text">
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  {tl('VOUCHER_BADGE', 'Official Payout Voucher')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-primary">
                  {voucher.branch}
                </span>
              </div>
              <DialogTitle className="text-xl font-bold tracking-tight text-on-primary">{tl('VOUCHER_TITLE', 'Referral Reward Voucher')}</DialogTitle>
              <p className="text-xs opacity-90">
                {tl('VOUCHER_NO_LABEL', 'Voucher No')}: <span className="font-mono font-bold">{voucher.voucherId}</span>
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

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="rounded-xl border border-success bg-success-bg p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="text-xs text-text-secondary uppercase tracking-wider block">{tl('VOUCHER_BENEFICIARY', 'Student Beneficiary')}</span>
                <h3 className="text-base font-bold text-text-primary">{voucher.studentName}</h3>
                <span className="text-xs font-mono text-text-secondary">{voucher.smartId}</span>
              </div>
              <div className="text-end">
                <span className="text-xs text-text-secondary uppercase tracking-wider block">{tl('VOUCHER_DISBURSED_AMOUNT', 'Disbursed Amount')}</span>
                <span className="text-xl font-extrabold text-success-text font-mono tabular-nums">{formatAdminFinanceReferralsInr(amountMajor, fractionDigits, ccy)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <span className="text-text-secondary block">{tl('VOUCHER_CHANNEL', 'Settlement Channel')}</span>
                <span className="font-semibold text-text-primary">
                  {voucher.mode === 'fee_adjustment' ? tl('VOUCHER_ADJUSTED_FEE', 'Fee Credit Note (Manual Apply)') : voucher.subChannel || tl('VOUCHER_CASH_UPI', 'Cash/UPI')}
                </span>
              </div>
              <div>
                <span className="text-text-secondary block">{tl('VOUCHER_DATE_TIME', 'Date & Time')}</span>
                <span className="font-semibold text-text-primary tabular-nums">{voucher.disbursedAt}</span>
              </div>
              {voucher.invoiceCreditNote && (
                <div>
                  <span className="text-text-secondary block">{tl('VOUCHER_CREDIT_NOTE', 'Credit Note Ref')}</span>
                  <span className="font-mono font-bold text-success-text">{voucher.invoiceCreditNote}</span>
                </div>
              )}
              {voucher.utrReference && (
                <div>
                  <span className="text-text-secondary block">{tl('VOUCHER_UTR', 'Transaction UTR')}</span>
                  <span className="font-mono font-bold text-primary-text">{voucher.utrReference}</span>
                </div>
              )}
              {voucher.studentUpi && (
                <div>
                  <span className="text-text-secondary block">{tl('VOUCHER_STUDENT_UPI', 'Beneficiary UPI')}</span>
                  <span className="font-mono font-semibold text-text-primary">{voucher.studentUpi}</span>
                </div>
              )}
            </div>

            {voucher.notes && (
              <div className="border-t border-border pt-2 text-xs text-text-secondary">
                <span className="font-semibold text-text-primary">{tl('VOUCHER_REMARKS', 'Accounts Remarks')}: </span>
                <span>{voucher.notes}</span>
              </div>
            )}
          </div>
          <p className="text-xs text-text-secondary" data-testid="referral-voucher-manual-share-notice">
            {tl('VOUCHER_WA_MANUAL_NOTICE', 'WhatsApp opens a pre-filled draft for manual sending — no message is sent automatically.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 p-4 bg-surface-highlight border-t border-border">
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success bg-success-bg px-3 py-2 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity"
            title={tl('VOUCHER_WA_TITLE', 'Share voucher with student on WhatsApp')}
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tl('VOUCHER_WA_BTN', 'WhatsApp Voucher')}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            >
              {tl('CLOSE_BTN', 'Close')}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              data-testid="admin-print-referral-voucher-btn"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary hover:bg-primary-hover text-on-primary px-4 py-2 text-xs font-semibold shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{tl('VOUCHER_PRINT_BTN', 'Print Voucher')}</span>
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AdminFinanceReferralPayoutVoucherModal;
