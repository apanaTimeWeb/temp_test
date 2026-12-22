'use client';

import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import { useManagerFinesPaymentsFormatting } from '@/app/frontend_manager/manager_finance/finance_fines_payments/hooks/ManagerFinanceFinesPaymentsFormattingHook';
import { Mail, MessageSquare, Printer, Receipt, Smartphone, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId } from 'react';

export interface ManagerFinanceFinesPaymentsReceiptModalProps {
  receipt: ManagerReceiptRecord | null;
  onClose: () => void;
  formatCurrency: (amount: number) => string;
  onPrint: (receipt: ManagerReceiptRecord) => void;
  onShareWhatsApp: (receipt: ManagerReceiptRecord) => void;
  onShareEmail: (receipt: ManagerReceiptRecord) => void;
  onShareSms: (receipt: ManagerReceiptRecord) => void;
}

export default function ManagerFinanceFinesPaymentsReceiptModal({
  receipt,
  onClose,
  formatCurrency,
  onPrint,
  onShareWhatsApp,
  onShareEmail,
  onShareSms,
}: ManagerFinanceFinesPaymentsReceiptModalProps) {
  const tManagerUi = useTranslations('manager.manager_fines_payments.ui');
  const { formatDateTime } = useManagerFinesPaymentsFormatting();
  const titleId = useId();

  useEffect(() => {
    if (!receipt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [receipt, onClose]);

  if (!receipt) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        className="bg-card border border-border rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto flex flex-col motion-safe:animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-border bg-surface-highlight">
          <div className="flex items-center gap-2">
            <Receipt className="text-text-primary" size={20} aria-hidden="true" />
            <h3 id={titleId} className="font-bold text-text-primary text-base">
              {tManagerUi('receipt_details_title', { receiptNumber: receipt.receiptNumber })}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tManagerUi('close')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-card text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-surface-highlight border border-border text-xs font-mono">
            <div><span className="text-text-secondary block">{tManagerUi('txn_id_8a207d')}</span><span className="font-bold text-text-primary">{receipt.txnId}</span></div>
            <div><span className="text-text-secondary block">{tManagerUi('receipt_number_label')}</span><span className="font-bold text-text-primary">{receipt.receiptNumber}</span></div>
            <div><span className="text-text-secondary block">{tManagerUi('member_6853c9')}</span><span className="font-bold text-text-primary">{receipt.member}</span></div>
            <div><span className="text-text-secondary block">{tManagerUi('contact_phone_label')}</span><span className="text-text-primary">{receipt.phone ? `+91 ${receipt.phone}` : '—'}</span></div>
            <div><span className="text-text-secondary block">{tManagerUi('membership_plan_label')}</span><span className="font-semibold text-text-primary">{receipt.plan}</span></div>
            <div><span className="text-text-secondary block">{tManagerUi('mode')}</span><span className="font-semibold text-text-primary uppercase">{receipt.mode}</span></div>
            <div><span className="text-text-secondary block">{tManagerUi('date_time_853aab')}</span><span className="text-text-primary">{formatDateTime(receipt.date)}</span></div>
            <div><span className="text-text-secondary block">{tManagerUi('collected_by_898bb0')}</span><span className="font-semibold text-text-primary">{receipt.collectedBy}</span></div>
            <div><span className="text-text-secondary block">{tManagerUi('status')}</span><span className="mgr-badge mgr-badge--success text-xs font-bold">{receipt.status}</span></div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-card space-y-2 text-sm">
            <div className="flex justify-between text-text-secondary">
              <span>{tManagerUi('base_fee_label')}</span>
              <span>{formatCurrency(receipt.amount - receipt.lateFee)}</span>
            </div>
            <div className="flex justify-between text-text-secondary">
              <span>{tManagerUi('late_fee_label')}</span>
              <span className={receipt.lateFee > 0 ? 'text-warning-text font-bold' : ''}>{formatCurrency(receipt.lateFee)}</span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between font-bold text-base text-text-primary">
              <span>{tManagerUi('total_paid_label')}</span>
              <span className="text-success-text">{formatCurrency(receipt.amount)}</span>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">{tManagerUi('share_print_options')}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" onClick={() => onPrint(receipt)} className="flex items-center justify-center gap-1.5 min-h-11 py-2 px-3 rounded-lg border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                <Printer size={14} aria-hidden="true" /> {tManagerUi('btn_print')}
              </button>
              <button type="button" onClick={() => onShareWhatsApp(receipt)} className="flex items-center justify-center gap-1.5 min-h-11 py-2 px-3 rounded-lg bg-success-bg text-success-text border border-border text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                <MessageSquare size={14} className="fin-wa-accent" aria-hidden="true" /> {tManagerUi('whatsapp')}
              </button>
              <button type="button" onClick={() => onShareEmail(receipt)} className="flex items-center justify-center gap-1.5 min-h-11 py-2 px-3 rounded-lg bg-primary hover:opacity-90 text-on-primary text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                <Mail size={14} aria-hidden="true" /> {tManagerUi('email')}
              </button>
              <button type="button" onClick={() => onShareSms(receipt)} className="flex items-center justify-center gap-1.5 min-h-11 py-2 px-3 rounded-lg bg-info hover:opacity-90 text-on-info text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                <Smartphone size={14} aria-hidden="true" /> {tManagerUi('btn_sms')}
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-border bg-surface-highlight flex justify-end">
          <button type="button" onClick={onClose} className="mgr-btn-secondary mgr-btn-sm cursor-pointer">
            {tManagerUi('close')}
          </button>
        </div>
      </div>
    </div>
  );
}
