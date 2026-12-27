'use client';

import type { AdminFinanceDemoReferrer } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { formatAdminFinanceCurrency } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/AdminFinanceReferralsFormat';
import { formatAdminFinanceReferralsInr, getAdminFinanceReferralsCurrencySymbol } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/formatAdminFinanceReferralsInr';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { AlertCircle, CheckCircle2, CreditCard, Gift, Receipt, Wallet, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useState } from 'react';

interface AdminFinanceReferralsRedeemModalProps {
  referrer: AdminFinanceDemoReferrer | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmRedeem: (
    referrerId: number,
    amountMinor: number,
    mode: 'fee_adjustment' | 'cash_upi',
    notes: string,
    voucherMeta?: {
      subChannel?: string;
      utrReference?: string;
      studentUpi?: string;
      invoiceCreditNote?: string;
    },
  ) => void;
}

function getCurrencyMinorDivisor(currencyCode: string): number {
  const code = /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  try {
    const digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
    return 10 ** digits;
  } catch {
    return 100;
  }
}

function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIndex = cleaned.indexOf('.');
  if (dotIndex === -1) return cleaned;
  return cleaned.slice(0, dotIndex + 1) + cleaned.slice(dotIndex + 1).replace(/\./g, '');
}

export function AdminFinanceReferralsRedeemModal({
  referrer,
  isOpen,
  onClose,
  onConfirmRedeem,
}: AdminFinanceReferralsRedeemModalProps) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');
  const tl = (k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f);
  const [mode, setMode] = useState<'fee_adjustment' | 'cash_upi'>('fee_adjustment');
  const [subChannel, setSubChannel] = useState<'UPI' | 'CASH'>('UPI');
  const [amountRupees, setAmountRupees] = useState<string>('');
  const [utrNumber, setUtrNumber] = useState<string>('');
  const [creditNoteNo, setCreditNoteNo] = useState<string>('');
  const [studentUpi, setStudentUpi] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (referrer) {
      const divisor = getCurrencyMinorDivisor(referrer.currency ?? 'INR');
      setAmountRupees(String(referrer.balance / divisor));
      setCreditNoteNo(`CR-REF-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`);
      setUtrNumber('');
      setStudentUpi('');
      setNotes('Credit note generated for manual application against upcoming desk subscription invoice');
      setError(null);
    }
  }, [referrer?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen || !referrer) return null;

  const ccy = referrer.currency ?? 'INR';
  const divisor = getCurrencyMinorDivisor(ccy);
  const maxBalanceRupees = referrer.balance / divisor;
  const parsedAmountRupees = amountRupees === '' || amountRupees === '.' ? NaN : Number(amountRupees);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(parsedAmountRupees) || parsedAmountRupees <= 0) {
      const zeroFmt = formatAdminFinanceReferralsInr(0, 0, ccy);
      setError(tl('REDEEM_ERR_INVALID', `Please enter a valid redemption amount greater than ${zeroFmt}.`, { min: zeroFmt }));
      const el = document.getElementById('redeem-amount');
      if (el) { el.setAttribute('aria-invalid', 'true'); el.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' }); el.focus({ preventScroll: true }); }
      return;
    }
    const amountMinor = Math.round(parsedAmountRupees * divisor);
    if (amountMinor > referrer.balance) {
      const maxFmt = formatAdminFinanceReferralsInr(maxBalanceRupees, divisor === 1 ? 0 : 2, ccy);
      setError(tl('REDEEM_ERR_MAX', `Amount cannot exceed the available balance of ${maxFmt}.`, { max: maxFmt }));
      const el = document.getElementById('redeem-amount');
      if (el) { el.setAttribute('aria-invalid', 'true'); el.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' }); el.focus({ preventScroll: true }); }
      return;
    }
    if (mode === 'cash_upi' && subChannel === 'UPI' && !utrNumber.trim()) {
      setError(tl('REDEEM_ERR_UTR', 'Please provide the UPI Transaction UTR / Reference number for accounting.'));
      const el = document.getElementById('ref-utr-input');
      if (el) { el.setAttribute('aria-invalid', 'true'); el.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' }); el.focus({ preventScroll: true }); }
      return;
    }

    const voucherMeta = {
      subChannel: mode === 'fee_adjustment' ? 'Fee Credit Note' : subChannel === 'UPI' ? 'UPI Transfer' : 'Counter Cash Handover',
      utrReference: mode === 'cash_upi' && subChannel === 'UPI' ? utrNumber.trim() : undefined,
      studentUpi: mode === 'cash_upi' && subChannel === 'UPI' && studentUpi.trim() ? studentUpi.trim() : undefined,
      invoiceCreditNote: mode === 'fee_adjustment' ? creditNoteNo.trim() : undefined,
    };

    onConfirmRedeem(referrer.id, amountMinor, mode, notes, voucherMeta);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog p-0">
        <div className="bg-primary px-6 py-5 text-on-primary">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-card px-2 py-0.5 text-xs font-semibold text-primary-text">
                  <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                  {tl('REDEEM_BADGE', 'Referral Reward Clearance & Voucher')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-primary">
                  {referrer.branch || '—'}
                </span>
              </div>
              <DialogTitle className="text-xl font-bold tracking-tight text-on-primary">{tl('REDEEM_TITLE', 'Disburse Referral Bonus')}</DialogTitle>
              <p className="text-xs opacity-90">
                {tl('REDEEM_STUDENT_LABEL', 'Student')}: <span className="font-semibold">{referrer.name}</span> ({referrer.smartId})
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

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-3 gap-3 rounded-xl border border-border bg-surface-highlight p-3.5 text-center">
            <div>
              <span className="text-xs text-text-secondary block">{tl('REDEEM_TOTAL_EARNED', 'Total Earned')}</span>
              <span className="text-sm font-bold text-text-primary mt-0.5 block font-mono tabular-nums">{formatAdminFinanceCurrency(referrer.bonusEarned, ccy)}</span>
            </div>
            <div className="border-x border-border">
              <span className="text-xs text-text-secondary block">{tl('REDEEM_ALREADY_REDEEMED', 'Already Redeemed')}</span>
              <span className="text-sm font-bold text-text-secondary mt-0.5 block font-mono tabular-nums">{formatAdminFinanceCurrency(referrer.redeemed, ccy)}</span>
            </div>
            <div>
              <span className="text-xs text-success-text font-semibold block">{tl('REDEEM_AVAILABLE', 'Available Balance')}</span>
              <span className="text-base font-extrabold text-success-text mt-0.5 block font-mono tabular-nums">{formatAdminFinanceCurrency(referrer.balance, ccy)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
              {tl('REDEEM_CHANNEL_LABEL', 'Disbursement Channel')} *
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setMode('fee_adjustment');
                  setNotes('Credit note generated for manual application against upcoming desk subscription invoice');
                }}
                className={`flex flex-col items-start gap-1 p-3 rounded-xl border text-start motion-safe:transition-colors ${
                  mode === 'fee_adjustment' ? 'border-success bg-success-bg ring-2 ring-primary' : 'border-border bg-card hover:bg-surface-hover'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold text-xs text-text-primary">
                  <CreditCard className="h-4 w-4 text-success-text" aria-hidden="true" />
                  <span>{tl('REDEEM_MODE_FEE', 'Adjust in Next Fee')}</span>
                </div>
                <p className="text-xs text-text-secondary leading-tight">
                  {tl('REDEEM_MODE_FEE_DESC', "Generates an Invoice Credit Note to apply manually when recording the student's next desk subscription fee")}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('cash_upi');
                  setNotes('Paid via Cash / UPI Counter Transfer');
                }}
                className={`flex flex-col items-start gap-1 p-3 rounded-xl border text-start motion-safe:transition-colors ${
                  mode === 'cash_upi' ? 'border-border-focus bg-primary-subtle ring-2 ring-primary' : 'border-border bg-card hover:bg-surface-hover'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold text-xs text-text-primary">
                  <Wallet className="h-4 w-4 text-primary-text" aria-hidden="true" />
                  <span>{tl('REDEEM_MODE_CASH_UPI', 'Disburse Cash / UPI')}</span>
                </div>
                <p className="text-xs text-text-secondary leading-tight">
                  {tl('REDEEM_MODE_CASH_UPI_DESC', 'Disburse reward immediately and issue an official printable Payout Voucher')}
                </p>
              </button>
            </div>
          </div>

          {mode === 'fee_adjustment' ? (
            <div className="rounded-xl border border-success bg-success-bg p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-success-text flex items-center gap-1.5">
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" /> {tl('REDEEM_CREDIT_NOTE_HEADING', 'Generated Invoice Credit Note:')}
                </span>
                <span className="font-mono text-xs font-bold text-success-text">{creditNoteNo}</span>
              </div>
              <p className="text-xs text-text-secondary">
                {tl('REDEEM_CREDIT_NOTE_DESC', `This ${formatAdminFinanceReferralsInr(Number.isFinite(parsedAmountRupees) ? parsedAmountRupees : 0, 0, ccy)} voucher is recorded in the Referral Ledger. Apply credit note ${creditNoteNo} manually when recording ${referrer.name}'s next monthly fee receipt.`, { amount: formatAdminFinanceReferralsInr(Number.isFinite(parsedAmountRupees) ? parsedAmountRupees : 0, 0, ccy), note: creditNoteNo, name: referrer.name })}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-border-focus bg-primary-subtle p-3.5 space-y-3">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold cursor-pointer text-text-primary">
                  <input type="radio" name="referralSubChannel" value="UPI" checked={subChannel === 'UPI'} onChange={() => setSubChannel('UPI')} />
                  <span>{tl('REDEEM_SUB_UPI', 'UPI Instant Transfer')}</span>
                </label>
                <label className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold cursor-pointer text-text-primary">
                  <input type="radio" name="referralSubChannel" value="CASH" checked={subChannel === 'CASH'} onChange={() => setSubChannel('CASH')} />
                  <span>{tl('REDEEM_SUB_CASH', 'Cash Handover at Counter')}</span>
                </label>
              </div>
              {subChannel === 'UPI' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label htmlFor="ref-utr-input" className="text-xs font-semibold text-text-secondary block mb-1">{tl('REDEEM_UTR_LABEL', 'Transaction UTR / Ref No')} *</label>
                    <input id="ref-utr-input" maxLength={100} type="text" required aria-describedby={error ? 'redeem-form-error' : undefined} value={utrNumber} onChange={(e) => { setUtrNumber(e.target.value); setError(null); e.currentTarget.removeAttribute('aria-invalid'); }} placeholder="e.g. 412398512401" className="min-h-11 w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
                  </div>
                  <div>
                    <label htmlFor="ref-upi-id-input" className="text-xs font-semibold text-text-secondary block mb-1">{tl('REDEEM_UPI_ID_LABEL', 'Student UPI ID / Phone')}</label>
                    <input id="ref-upi-id-input" maxLength={100} type="text" value={studentUpi} onChange={(e) => setStudentUpi(e.target.value)} placeholder="e.g. rahul@okaxis" className="min-h-11 w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-input text-text-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label htmlFor="redeem-amount" className="text-xs font-bold uppercase tracking-wider text-text-secondary">{tl('REDEEM_AMOUNT_LABEL', 'Redemption Amount')} ({getAdminFinanceReferralsCurrencySymbol(ccy)} {ccy})</label>
              <button type="button" onClick={() => { setAmountRupees(String(maxBalanceRupees)); setError(null); }} className="inline-flex min-h-11 items-center text-xs text-primary-text hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1">
                {tl('REDEEM_MAX_BTN', `Max Available (${formatAdminFinanceReferralsInr(maxBalanceRupees, 0, ccy)})`, { amount: formatAdminFinanceReferralsInr(maxBalanceRupees, 0, ccy) })}
              </button>
            </div>
            <div className="relative">
              <span className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary font-bold text-sm">{getAdminFinanceReferralsCurrencySymbol(ccy)}</span>
              <input id="redeem-amount" type="text" inputMode="decimal" aria-describedby={error ? 'redeem-form-error' : undefined} value={amountRupees} onChange={(e) => { setAmountRupees(sanitizeDecimalInput(e.target.value)); setError(null); e.currentTarget.removeAttribute('aria-invalid'); }} className="min-h-11 w-full ps-8 pe-3 py-2 text-sm rounded-lg border border-border bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-mono font-semibold tabular-nums" placeholder={tl('REDEEM_AMOUNT_PH', 'Enter amount...')} required />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="redeem-notes" className="text-xs font-bold uppercase tracking-wider text-text-secondary">{tl('REDEEM_NOTES_LABEL', 'Accounts Reference / Notes')}</label>
            <input maxLength={250} id="redeem-notes" type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-11 w-full px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" placeholder={tl('REDEEM_NOTES_PH', 'e.g. Adjusted in May 2026 invoice, or UPI UTR: 8942019')} />
          </div>

          {error && (
            <div id="redeem-form-error" role="alert" className="flex items-center gap-2 rounded-lg bg-danger-bg border border-danger p-2.5 text-xs text-danger-text">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
              {tl('CANCEL_BTN', 'Cancel')}
            </button>
            <button type="submit" data-testid="admin-confirm-referral-disbursement-btn" aria-label={tl('REDEEM_CONFIRM_BTN', 'Confirm Disbursement & Generate Voucher')} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary hover:bg-primary-hover text-on-primary px-4 py-2 text-xs font-semibold shadow-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{tl('REDEEM_CONFIRM_BTN', 'Confirm Disbursement & Generate Voucher')}</span>
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminFinanceReferralsRedeemModal;
