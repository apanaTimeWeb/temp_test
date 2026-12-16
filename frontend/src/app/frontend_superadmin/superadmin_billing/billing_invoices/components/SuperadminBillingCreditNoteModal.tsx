'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, X } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';

interface SuperadminBillingCreditNoteModalProps {
  invoice: SuperadminBillingInvoiceSample;
  onClose: () => void;
  onCreditNoteIssued: (creditNoteId: string, amount: number, reason: string) => Promise<void> | void;
  isSubmitting?: boolean;
}

export default function SuperadminBillingCreditNoteModal({
  invoice,
  onClose,
  onCreditNoteIssued,
  isSubmitting = false,
}: SuperadminBillingCreditNoteModalProps) {
  useModalScrollLock(true);
  const [amount, setAmount] = useState<number>(invoice.amount);
  const [reason, setReason] = useState<'Cancellation' | 'Billing Error' | 'Goodwill Refund' | 'Plan Downgrade'>('Cancellation');
  const [notes, setNotes] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!Number.isFinite(amount) || amount < 1 || amount > invoice.amount) {
      setSubmitError(`Credit amount must be between ₹1 and ₹${invoice.amount.toLocaleString('en-IN')}.`);
      return;
    }
    const suffix = globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 6).toUpperCase() || Date.now().toString(36).toUpperCase();
    const cnId = `CN-2026-${suffix}`;
    try {
      await onCreditNoteIssued(cnId, amount, reason);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to issue credit note.');
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="credit-note-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-dialog text-text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
          aria-label="Close credit note modal"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2 mb-4 border-b border-border pb-3 pr-8">
          <RotateCcw className="text-warning-text shrink-0" size={20} />
          <div>
            <h3 id="credit-note-modal-title" className="text-base font-bold text-text-primary">
              Issue GST Credit Note & Process Refund
            </h3>
            <p className="text-xs text-text-secondary">Linked to Invoice {invoice.id} • {invoice.tenant}</p>
          </div>
        </div>

        <form onSubmit={handleIssue} className="space-y-4 text-xs">
          {submitError && (
            <div className="rounded-xl border border-border bg-danger-bg p-3 text-xs text-danger-text" role="alert">
              {submitError}
            </div>
          )}
          <div className="p-3 rounded-xl border border-border bg-primary-subtle grid grid-cols-1 sm:grid-cols-2 gap-2 text-text-primary">
            <div>
              <span className="text-text-secondary block text-xs">Original Invoice Amount:</span>
              <span className="font-mono font-bold text-text-primary text-sm">₹{invoice.amount.toLocaleString('en-IN')}</span>
            </div>
            <div>
              <span className="text-text-secondary block text-xs">GST Treatment:</span>
              <span className="font-semibold text-success-text">18% GST Credit Adjustment</span>
            </div>
          </div>

          <div>
            <label className="block text-text-secondary mb-1 font-medium">Credit Note / Refund Amount (INR)</label>
            <input
              type="number"
              min={1}
              max={invoice.amount}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-input text-text-primary font-mono font-bold focus:outline-none focus:border-border-focus"
              required
            />
          </div>

          <div>
            <label className="block text-text-secondary mb-1 font-medium">Refund / Adjustment Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as never)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
            >
              <option value="Cancellation" className="bg-popover text-text-primary">Subscription Cancellation (Prorated Balance)</option>
              <option value="Billing Error" className="bg-popover text-text-primary">Billing Error / Duplicate Payment</option>
              <option value="Plan Downgrade" className="bg-popover text-text-primary">Plan Downgrade Adjustment</option>
              <option value="Goodwill Refund" className="bg-popover text-text-primary">Customer Retention Goodwill Credit</option>
            </select>
          </div>

          <div>
            <label className="block text-text-secondary mb-1 font-medium">Audit Notes & Explanation</label>
            <textarea maxLength={1000}
              rows={2}
              placeholder="Provide internal compliance justification..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:border-border-focus"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-warning hover:opacity-90 text-on-warning text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Issuing...' : 'Issue Credit Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}
