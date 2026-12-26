'use client';
// RESPONSIBILITY: Inline reverse-payment action with 2-step confirmation (PATCH /api/v1/admin/finance/payments/:id/reverse).

import { reverseAdminFinancePayment } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';
import { resolveAdminFinancePaymentsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_payments/utils/resolveAdminFinancePaymentsErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';
import { RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

export function AdminFinancePaymentReverseButton({ paymentId, receiptNumber, onSuccess }: { paymentId: string; receiptNumber: string; onSuccess: () => void }) {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = (key: string, fallback: string, values?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const keyRef = useRef<string | null>(null);

  const handleReverse = async () => {
    if (busy) return;
    if (!keyRef.current) keyRef.current = createIdempotencyKey();
    setBusy(true);
    try {
      await reverseAdminFinancePayment(paymentId, keyRef.current);
      keyRef.current = null;
      setConfirming(false);
      toast.success(tl('PAY_REVERSE_SUCCESS', `Payment ${receiptNumber} reversed and journal posted.`, { number: receiptNumber }), { id: `admin-finance-payment-rev-${paymentId}` });
      onSuccess();
    } catch (err) {
      toast.error(
        resolveAdminFinancePaymentsErrorMessage(err, {
          network: t('PAYMENT_ERROR_NETWORK'),
          timeout: t('PAYMENT_ERROR_TIMEOUT'),
          generic: t('PAYMENT_ERROR_GENERIC'),
        }),
        { id: `admin-finance-payment-rev-err-${paymentId}` },
      );
    } finally {
      setBusy(false);
    }
  };

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
        <button type="button" disabled={busy} onClick={() => void handleReverse()} className="min-h-11 rounded-lg bg-danger px-2.5 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer">{busy ? '...' : tl('PAY_CONFIRM', 'Confirm')}</button>
        <button type="button" disabled={busy} onClick={() => setConfirming(false)} className="min-h-11 rounded-lg border border-border bg-card px-2.5 text-xs text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{tl('PAY_NO', 'No')}</button>
      </span>
    );
  }
  const reverseLabel = tl('PAY_REVERSE_ARIA', `Reverse payment ${receiptNumber}`, { number: receiptNumber });
  return (
    <button type="button" data-testid={`admin-finance-payment-reverse-${paymentId}`} onClick={(e) => { e.stopPropagation(); setConfirming(true); }} title={reverseLabel} aria-label={reverseLabel} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
      <RotateCcw size={15} strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
}
