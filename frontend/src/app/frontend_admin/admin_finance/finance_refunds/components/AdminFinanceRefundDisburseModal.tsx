'use client';

import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import { resolveRefundMajorAmount } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/AdminFinanceRefundsFormat';
import { formatAdminFinanceRefundsInr } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/formatAdminFinanceRefundsInr';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { AlertCircle, Building2, CheckCircle2, Receipt, Smartphone, Wallet, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useState } from 'react';

export interface RefundDisbursementPayload {
  paymentMethod: string;
  transactionUtr: string;
  beneficiaryAccount: string;
  receiptNumber: string;
  disbursedAt: string;
  notes: string;
}

interface AdminFinanceRefundDisburseModalProps {
  refund: AdminFinanceRefund | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmDisburse: (refundId: string | number, payload: RefundDisbursementPayload) => void;
}

export function AdminFinanceRefundDisburseModal({
  refund,
  isOpen,
  onClose,
  onConfirmDisburse,
}: AdminFinanceRefundDisburseModalProps) {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = (k: string, f: string) => (typeof t.has === 'function' && t.has(k) ? t(k) : f);
  const [channel, setChannel] = useState<'UPI' | 'BANK' | 'CASH'>('UPI');
  const [utrNumber, setUtrNumber] = useState<string>('');
  const [beneficiary, setBeneficiary] = useState<string>('');
  const [receiptNo, setReceiptNo] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (refund) {
      setChannel('UPI');
      setUtrNumber('');
      setReceiptNo(`RCT-REF-${new Date().getFullYear()}-${refund.id}`);
      setBeneficiary('');
      setNotes('Security deposit refund after library seat & key clearance');
      setError(null);
    }
  }, [refund]);

  if (!isOpen || !refund) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (channel !== 'CASH' && !utrNumber.trim()) {
      setError(tl('REF_DISBURSE_UTR_ERROR', 'Please provide the Bank / UPI Transaction UTR Number.'));
      const utrInput = document.getElementById('refund-utr');
      if (utrInput) {
        utrInput.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        utrInput.focus({ preventScroll: true });
      }
      return;
    }

    const now = new Date();
    const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const payload: RefundDisbursementPayload = {
      paymentMethod: channel === 'UPI' ? 'UPI Transfer' : channel === 'BANK' ? 'IMPS / NEFT Bank Transfer' : 'Cash Handover at Counter',
      transactionUtr: channel === 'CASH' ? 'CASH-COUNTER' : utrNumber.trim(),
      beneficiaryAccount: beneficiary.trim(),
      receiptNumber: receiptNo.trim(),
      disbursedAt: localDate,
      notes: notes.trim(),
    };

    onConfirmDisburse(refund.id, payload);
  };

  const currencyCode = refund.currencyCode ?? 'INR';
  const unit = refund.amountUnit ?? 'major';
  const netMajor = resolveRefundMajorAmount(refund.netRefund, currencyCode, unit);
  const depositMajor = resolveRefundMajorAmount(refund.depositHeld, currencyCode, unit);
  const deductionMajor = resolveRefundMajorAmount(refund.deductionAmount, currencyCode, unit);

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog p-0">
        <div className="bg-primary px-6 py-5 text-on-primary">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-card px-2 py-0.5 text-xs font-semibold text-primary-text">
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  {tl('REF_DISB_BADGE', 'Refund Payout & UTR Entry')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-primary">
                  {refund.branchName || '—'}
                </span>
              </div>
              <DialogTitle className="text-xl font-bold tracking-tight text-on-primary">{tl('REF_DISB_TITLE', 'Record Refund Transfer')}</DialogTitle>
              <p className="text-xs opacity-90">
                {t('STUDENT')}: <span className="font-semibold">{refund.studentName}</span> ({refund.smartId})
              </p>
            </div>
            <button
              type="button"
              data-testid="admin_finance_refunds-disburse-close"
              onClick={onClose}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 text-on-primary hover:opacity-80 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-primary"
              aria-label={tl('REF_CLOSE_DIALOG', 'Close dialog')}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between rounded-xl border border-success bg-success-bg p-4">
            <div>
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">{tl('REF_DISB_NET_PAYABLE', 'Net Refund Payable')}</span>
              <span className="text-2xl font-extrabold text-success-text font-mono tabular-nums">
                {formatAdminFinanceRefundsInr(netMajor, 2, currencyCode)}
              </span>
            </div>
            <div className="text-end text-xs text-text-secondary tabular-nums">
              <div>{tl('REF_DISB_HELD', 'Held')}: {formatAdminFinanceRefundsInr(depositMajor, 2, currencyCode)}</div>
              {deductionMajor > 0 && (
                <div className="text-danger-text">{t('DEDUCTION')}: -{formatAdminFinanceRefundsInr(deductionMajor, 2, currencyCode)}</div>
              )}
            </div>
          </div>

          <div className="space-y-1.5" role="group" aria-labelledby="refund-channel-label">
            <span id="refund-channel-label" className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
              {tl('REF_DISB_METHOD_LABEL', 'Payment Transfer Method')} *
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                aria-pressed={channel === 'UPI'}
                onClick={() => { setChannel('UPI'); setError(null); }}
                className={`flex min-h-11 flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors ${
                  channel === 'UPI'
                    ? 'border-success bg-success-bg text-success-text ring-2 ring-success'
                    : 'border-border bg-card text-text-secondary hover:bg-surface-hover'
                }`}
              >
                <Smartphone className="h-4 w-4 mb-1" aria-hidden="true" />
                <span>{tl('REF_DISB_UPI', 'UPI Transfer')}</span>
              </button>

              <button
                type="button"
                aria-pressed={channel === 'BANK'}
                onClick={() => { setChannel('BANK'); setError(null); }}
                className={`flex min-h-11 flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors ${
                  channel === 'BANK'
                    ? 'border-info bg-info-bg text-info-text ring-2 ring-info'
                    : 'border-border bg-card text-text-secondary hover:bg-surface-hover'
                }`}
              >
                <Building2 className="h-4 w-4 mb-1" aria-hidden="true" />
                <span>{tl('REF_DISB_BANK', 'Bank IMPS / NEFT')}</span>
              </button>

              <button
                type="button"
                aria-pressed={channel === 'CASH'}
                onClick={() => { setChannel('CASH'); setError(null); }}
                className={`flex min-h-11 flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors ${
                  channel === 'CASH'
                    ? 'border-warning bg-warning-bg text-warning-text ring-2 ring-warning'
                    : 'border-border bg-card text-text-secondary hover:bg-surface-hover'
                }`}
              >
                <Wallet className="h-4 w-4 mb-1" aria-hidden="true" />
                <span>{tl('REF_DISB_CASH', 'Cash Counter')}</span>
              </button>
            </div>
          </div>

          {channel !== 'CASH' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="refund-utr" className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                  {tl('REF_DISB_UTR_LABEL', 'Transaction UTR / Bank Reference Number')} *
                </label>
                <span className="text-xs text-text-secondary font-mono">{tl('REF_DISB_UTR_HINT', '12-Digit Banking Ref')}</span>
              </div>
              <input
                maxLength={64}
                id="refund-utr"
                type="text"
                required
                aria-invalid={Boolean(error && !utrNumber.trim())}
                aria-describedby={error && !utrNumber.trim() ? 'refund-utr-error' : undefined}
                value={utrNumber}
                onChange={(e) => {
                  setUtrNumber(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. 412398572104 or CMS0912481"
                className="min-h-11 w-full px-3 py-2 text-sm rounded-lg border border-border bg-input text-text-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="refund-beneficiary" className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
                {channel === 'UPI' ? tl('REF_DISB_BEN_UPI', 'Beneficiary UPI ID') : channel === 'BANK' ? tl('REF_DISB_BEN_BANK', 'Account Number / IFSC') : tl('REF_DISB_BEN_CASH', 'Handed Over To')}
              </label>
              <input
                maxLength={100}
                id="refund-beneficiary"
                type="text"
                value={beneficiary}
                onChange={(e) => setBeneficiary(e.target.value)}
                placeholder={channel === 'UPI' ? 'student@okaxis' : 'HDFC0001 / A/C 9812401'}
                className="min-h-11 w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="refund-receipt-no" className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
                {tl('REF_DISB_RECEIPT_NO', 'Official Receipt Number')}
              </label>
              <input
                maxLength={64}
                id="refund-receipt-no"
                type="text"
                value={receiptNo}
                onChange={(e) => setReceiptNo(e.target.value)}
                className="min-h-11 w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-bold"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="refund-notes" className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
              {tl('REF_DISB_NOTES', 'Accounting Remarks')}
            </label>
            <input
              maxLength={250}
              id="refund-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={tl('REF_DISB_NOTES_PH', 'e.g. Deposit refunded upon key return and desk vacancy')}
              className="min-h-11 w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          {error && (
            <div id="refund-utr-error" role="alert" className="flex items-center gap-2 rounded-lg bg-danger-bg border border-danger p-2.5 text-xs text-danger-text">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              data-testid="admin_finance_refunds-disburse-cancel"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
            >
              {tl('REF_CANCEL', 'Cancel')}
            </button>
            <button
              type="submit"
              data-testid="admin-confirm-refund-transfer-btn"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-success text-on-success hover:opacity-90 px-4 py-2 text-xs font-semibold shadow-card motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{tl('REF_DISB_CONFIRM_BTN', 'Confirm Transfer & Generate Receipt')}</span>
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default AdminFinanceRefundDisburseModal;
