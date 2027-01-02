'use client';
// RESPONSIBILITY: Accessible Collect & Waive confirmation modal preventing accidental 1-click fine mutations (MG-P4-U16-B03, Rule 71).

import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { CheckCircle, ShieldAlert, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';

export interface FineActionTarget {
  kind: 'collect' | 'waive';
  fine: { id: string; member: string; amount: number };
}

interface ManagerFinanceFinesPaymentsActionModalProps {
  target: FineActionTarget | null;
  isSubmitting: boolean;
  formatCurrency: (minor: number) => string;
  onClose: () => void;
  onSubmitCollect: (payload: { id: string; member: string; amountPaidMinor: number; paymentMode: 'CASH' | 'UPI' | 'CARD' | 'BANK'; referenceId?: string }) => Promise<void>;
  onSubmitWaive: (payload: { id: string; member: string; waiveAmountMinor: number; reason: string }) => Promise<void>;
}

const MODES: ReadonlyArray<'CASH' | 'UPI' | 'CARD' | 'BANK'> = ['CASH', 'UPI', 'CARD', 'BANK'];

export function ManagerFinanceFinesPaymentsActionModal({
  target,
  isSubmitting,
  formatCurrency,
  onClose,
  onSubmitCollect,
  onSubmitWaive,
}: ManagerFinanceFinesPaymentsActionModalProps) {
  const titleId = useId();
  const amountId = useId();
  const modeId = useId();
  const refId = useId();
  const reasonId = useId();

  const [amountMajor, setAmountMajor] = useState('');
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'CARD' | 'BANK'>('UPI');
  const [referenceId, setReferenceId] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useModalScrollLock(Boolean(target));

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, isSubmitting, onClose]);

  useEffect(() => {
    if (!target) return;
    const minor = Math.max(0, target.fine.amount);
    setAmountMajor(minor > 0 ? (minor / 100).toFixed(minor % 100 === 0 ? 0 : 2) : '');
    setPaymentMode('UPI');
    setReferenceId('');
    setReason('');
    setFormError(null);
  }, [target]);

  if (!target) return null;

  const isCollect = target.kind === 'collect';
  const maxMinor = Math.max(0, target.fine.amount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = amountMajor.trim();
    let amountMinor = 0;
    if (/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
      const [whole, frac = ''] = cleaned.split('.');
      const big = BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
      if (big <= BigInt(Number.MAX_SAFE_INTEGER)) amountMinor = Number(big);
    }
    if (amountMinor < 1 || amountMinor > maxMinor) {
      setFormError(`Enter an amount between 0.01 and ${formatCurrency(maxMinor)}.`);
      return;
    }
    if (isCollect) {
      if (paymentMode !== 'CASH' && referenceId.trim().length === 0) {
        setFormError('Transaction reference is required for UPI, Card, or Bank payments.');
        return;
      }
      setFormError(null);
      await onSubmitCollect({
        id: target.fine.id,
        member: target.fine.member,
        amountPaidMinor: amountMinor,
        paymentMode,
        referenceId: referenceId.trim() || undefined,
      });
      return;
    }
    if (reason.trim().length < 3) {
      setFormError('Please provide a waiver reason (minimum 3 characters).');
      return;
    }
    setFormError(null);
    await onSubmitWaive({
      id: target.fine.id,
      member: target.fine.member,
      waiveAmountMinor: amountMinor,
      reason: reason.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay shadow-dialog"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-card">
          <div className="flex items-center gap-2.5">
            {isCollect ? (
              <CheckCircle size={18} className="text-success" aria-hidden="true" />
            ) : (
              <ShieldAlert size={18} className="text-warning" aria-hidden="true" />
            )}
            <div>
              <h2 id={titleId} className="text-base font-bold text-text-primary">
                {isCollect ? 'Collect Fine Payment' : 'Confirm Fine Waiver'}
              </h2>
              <p className="text-xs text-text-secondary">
                {target.fine.member} • Remaining: {formatCurrency(maxMinor)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover cursor-pointer"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          <div>
            <label htmlFor={amountId} className="block text-xs font-semibold text-text-secondary mb-1">
              {isCollect ? 'Amount to Collect (INR)' : 'Amount to Waive (INR)'}
            </label>
            <input
              id={amountId}
              name="fineActionAmount"
              type="number"
              step="0.01"
              min="0.01"
              max={(maxMinor / 100).toFixed(2)}
              required
              value={amountMajor}
              onChange={(e) => setAmountMajor(e.target.value)}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          {isCollect ? (
            <>
              <div>
                <label htmlFor={modeId} className="block text-xs font-semibold text-text-secondary mb-1">
                  Payment Mode
                </label>
                <select
                  id={modeId}
                  name="finePaymentMode"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as 'CASH' | 'UPI' | 'CARD' | 'BANK')}
                  className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  {MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={refId} className="block text-xs font-semibold text-text-secondary mb-1">
                  Transaction Reference {paymentMode !== 'CASH' ? '(Required)' : '(Optional)'}
                </label>
                <input
                  id={refId}
                  name="finePaymentReference"
                  type="text"
                  maxLength={120}
                  value={referenceId}
                  onChange={(e) => setReferenceId(e.target.value)}
                  className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
              </div>
            </>
          ) : (
            <div>
              <label htmlFor={reasonId} className="block text-xs font-semibold text-text-secondary mb-1">
                Waiver Reason (Required)
              </label>
              <textarea
                id={reasonId}
                name="fineWaiveReason"
                rows={3}
                maxLength={255}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          )}

          {formError && (
            <p role="alert" className="text-xs font-semibold text-danger-text">{formError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              data-testid={isCollect ? 'fines-collect-confirm-btn' : 'fines-waive-confirm-btn'}
              className={`min-h-11 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 ${
                isCollect ? 'bg-success text-on-success hover:opacity-90' : 'bg-warning text-on-primary hover:opacity-90'
              }`}
            >
              {isSubmitting ? 'Processing...' : isCollect ? 'Confirm Collection' : 'Confirm Waiver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
