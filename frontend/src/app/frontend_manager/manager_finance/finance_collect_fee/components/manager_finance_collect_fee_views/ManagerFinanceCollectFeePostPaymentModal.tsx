'use client';

import { useManagerCollectFeeDialogFocus } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/ManagerFinanceCollectFeeDialogFocus';
import { formatCollectFeeInr } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeUtilities';
import { normalizeCollectFeePhone } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeMapper';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { ArrowRight, CheckCircle2, MessageSquare, Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useRef } from 'react';
import { toast } from '@/lib/toast';

export interface FeeReceiptLineItem {
  id: string;
  label: string;
  amount: number;
}

export interface ManagerFinanceCollectFeePostPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiptNumber: string;
  studentName: string;
  smartId: string;
  phone: string;
  totalAmount: number;
  paymentMode: string;
  txnId?: string;
  billingPeriod?: string;
  lineItems?: FeeReceiptLineItem[];
}

export default function ManagerFinanceCollectFeePostPaymentModal({
  isOpen,
  onClose,
  receiptNumber,
  studentName,
  smartId,
  phone,
  totalAmount,
  paymentMode,
  txnId,
  billingPeriod,
  lineItems = [],
}: ManagerFinanceCollectFeePostPaymentModalProps) {
  const tManagerUi = useTranslations('manager.manager_collect_fee.ui');
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useManagerCollectFeeDialogFocus(dialogRef, onClose, isOpen);

  if (!isOpen) return null;

  const handlePrintThermal = () => {
    toast.success(tManagerUi('toast_thermal_print', { receiptNumber }), { id: 'collect-fee-post-print' });
    if (typeof window !== 'undefined') window.print();
  };

  const handleSendWhatsApp = () => {
    const targetPhone = normalizeCollectFeePhone(phone);
    if (!targetPhone) {
      toast.error(tManagerUi('toast_invalid_phone'), { id: 'collect-fee-post-wa-invalid' });
      return;
    }

    const itemsSummary =
      lineItems.length > 0
        ? lineItems.map((item) => `  • ${item.label}: ${formatCollectFeeInr(item.amount)}`).join('\n')
        : `  • ${tManagerUi('fee_collection_item')}: ${formatCollectFeeInr(totalAmount)}`;

    const rawMessage = tManagerUi('wa_receipt_message', {
      name: studentName,
      receiptNumber,
      smartId,
      total: formatCollectFeeInr(totalAmount),
      items: itemsSummary,
      mode: paymentMode.toUpperCase() + (txnId ? ` (Ref: ${txnId})` : ''),
      cycle: billingPeriod ? `\n• ${tManagerUi('billing_period_label')}: ${billingPeriod}` : '',
      date: new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' }),
    });
    const text = encodeURIComponent(rawMessage);

    const popup = window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    recordManualWhatsappDispatch({
      recipientPhone: targetPhone,
      messageContent: rawMessage,
      messageType: 'receipt',
    });
    toast.success(tManagerUi('toast_wa_receipt_opened', { name: studentName }), { id: 'collect-fee-post-wa' });
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4 motion-safe:animate-in fade-in motion-safe:duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="manager-finance-post-payment-modal"
    >
      <div ref={dialogRef} tabIndex={-1} className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-success bg-card p-6 shadow-2xl space-y-5 motion-safe:animate-in zoom-in-95 motion-safe:duration-200 print-target">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-success-bg border-2 border-success flex items-center justify-center text-success-text">
            <CheckCircle2 size={32} className="stroke-[2.5]" aria-hidden="true" />
          </div>
          <h2 id={titleId} className="text-xl font-black tracking-tight text-text-primary">
            {tManagerUi('post_payment_title')}
          </h2>
          <p className="text-xs text-text-secondary font-medium">{tManagerUi('post_payment_subtitle')}</p>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-success-text bg-success-bg px-3 py-1 rounded-full border border-border">
            <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
            <span>{tManagerUi('post_payment_auto_dispatch_badge')}</span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface-highlight p-4 space-y-3 text-xs">
          <div className="flex justify-between items-center pb-2 border-b border-border">
            <span className="text-text-secondary font-medium">{tManagerUi('receipt_number')}</span>
            <span className="font-mono font-bold text-text-primary bg-card px-2 py-0.5 rounded border border-border">
              {receiptNumber}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-text-secondary">{tManagerUi('student')}:</span>
            <span className="font-bold text-text-primary">
              {studentName} ({smartId})
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-text-secondary">{tManagerUi('payment_mode')}</span>
            <span className="font-semibold text-text-primary capitalize">
              {paymentMode} {txnId ? `• Ref: ${txnId}` : ''}
            </span>
          </div>

          {lineItems.length > 0 && (
            <div className="pt-2 border-t border-border space-y-1">
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">
                {tManagerUi('line_items_label')}
              </span>
              {lineItems.map((item) => (
                <div key={item.id} className="flex justify-between text-xs text-text-primary">
                  <span>{item.label}</span>
                  <span className="font-semibold">{formatCollectFeeInr(item.amount)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between items-center pt-2 border-t border-border text-sm font-black text-success-text">
            <span>{tManagerUi('total_collected')}:</span>
            <span>{formatCollectFeeInr(totalAmount)}</span>
          </div>
        </div>

        <div className="space-y-2.5 no-print">
          <button
            type="button"
            onClick={handlePrintThermal}
            data-testid="manager-finance-post-payment-print"
            className="w-full min-h-11 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-primary text-on-primary hover:opacity-90 motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Printer size={16} aria-hidden="true" />
            <span>{tManagerUi('btn_print_thermal')}</span>
          </button>

          <button
            type="button"
            onClick={handleSendWhatsApp}
            data-testid="manager-finance-post-payment-whatsapp"
            title={tManagerUi('title_send_wa_receipt_free')}
            className="w-full min-h-11 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-success text-on-success hover:opacity-90 motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <MessageSquare size={16} aria-hidden="true" />
            <span>{tManagerUi('btn_send_wa_receipt_web')}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            data-testid="manager-finance-post-payment-done"
            className="w-full min-h-11 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <span>{tManagerUi('btn_done_next_student')}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
