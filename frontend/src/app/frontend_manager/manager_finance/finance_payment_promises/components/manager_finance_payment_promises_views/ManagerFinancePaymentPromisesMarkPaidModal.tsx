'use client';
// RESPONSIBILITY: Accessible confirmation modal collecting actual payment mode & reference when marking a promise fulfilled (MG-P4-U17-B02).

import { useManagerPaymentPromisesDialogFocus } from '@/app/frontend_manager/manager_finance/finance_payment_promises/hooks/ManagerFinancePaymentPromisesDialogFocus';
import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { CheckCircle, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

interface ManagerFinancePaymentPromisesMarkPaidModalProps {
  promise: ManagerFinancePaymentPromisesPaymentPromiseSample | null;
  isSubmitting: boolean;
  formatCurrency: (minor: number) => string;
  onClose: () => void;
  onConfirm: (payload: { promise: ManagerFinancePaymentPromisesPaymentPromiseSample; mode: 'CASH' | 'UPI' | 'CARD' | 'BANK'; txnId?: string }) => Promise<void>;
}

const MODES: ReadonlyArray<'CASH' | 'UPI' | 'CARD' | 'BANK'> = ['CASH', 'UPI', 'CARD', 'BANK'];

export function ManagerFinancePaymentPromisesMarkPaidModal({
  promise,
  isSubmitting,
  formatCurrency,
  onClose,
  onConfirm,
}: ManagerFinancePaymentPromisesMarkPaidModalProps) {
  const titleId = useId();
  const modeId = useId();
  const txnIdInput = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'CASH' | 'UPI' | 'CARD' | 'BANK'>('UPI');
  const [txnId, setTxnId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useModalScrollLock(Boolean(promise));
  useManagerPaymentPromisesDialogFocus(dialogRef, () => { if (!isSubmitting) onClose(); }, Boolean(promise));

  useEffect(() => {
    if (!promise) return;
    setMode('UPI');
    setTxnId('');
    setError(null);
  }, [promise]);

  if (!promise) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode !== 'CASH' && !txnId.trim()) {
      setError('Transaction reference is required for UPI, Card, or Bank payments.');
      return;
    }
    setError(null);
    await onConfirm({ promise, mode, txnId: txnId.trim() || undefined });
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-dialog space-y-4"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <CheckCircle size={18} className="text-success" aria-hidden="true" />
            <div>
              <h2 id={titleId} className="text-base font-bold text-text-primary">Mark Promise Paid</h2>
              <p className="text-xs text-text-secondary">
                {promise.studentName} • {formatCurrency(promise.promisedAmount)}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor={modeId} className="block text-xs font-semibold text-text-primary mb-1">Payment Mode *</label>
            <select id={modeId} name="paymentMode" value={mode} onChange={(e) => setMode(e.target.value as 'CASH' | 'UPI' | 'CARD' | 'BANK')} className="mgr-input w-full min-h-11 text-sm">
              {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={txnIdInput} className="block text-xs font-semibold text-text-primary mb-1">
              Transaction Reference {mode !== 'CASH' ? '*' : '(Optional)'}
            </label>
            <input id={txnIdInput} name="txnId" type="text" maxLength={120} value={txnId} onChange={(e) => setTxnId(e.target.value)} className="mgr-input w-full min-h-11 text-sm" />
          </div>
          {error && <p role="alert" className="text-xs font-semibold text-danger-text">{error}</p>}
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <button type="button" onClick={onClose} className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-success text-on-success hover:opacity-90 disabled:opacity-50 cursor-pointer">
              {isSubmitting ? 'Saving...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
