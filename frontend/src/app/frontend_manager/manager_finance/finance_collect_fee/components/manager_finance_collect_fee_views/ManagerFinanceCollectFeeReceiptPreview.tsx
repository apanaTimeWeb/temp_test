'use client';
// RESPONSIBILITY: Render the finance collect fee receipt preview component without cross-bucket shared loaders.

import { useManagerCollectFeeFormatting } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/ManagerFinanceCollectFeeFormattingHook';
import type { ManagerFinanceCollectFeeReceiptPreviewProps } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';
import { normalizeCollectFeePhone } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeMapper';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { formatCollectFeeIstIsoDate } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeFormatting';
import { formatCollectFeeInr, maskManagerCollectFeePhone } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeUtilities';
import { getCurrentUser } from '@/lib/auth';
import { AlertCircle, BookOpen, CheckCircle, Loader2, MessageSquare, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

export function ManagerFinanceCollectFeeReceiptPreview({
  selectedStudent,
  mode,
  modeLabels,
  amount,
  total,
  isSubmitting,
  isCollectAvailable,
  receiptNumber,
  collectedBy = 'Branch Manager',
  feeCategory = 'Seat Monthly Fee',
  collectionTypeLabel = 'Monthly Fee / Renewal',
  billingMonth,
  billingPeriod,
  nextDueDate,
  balanceRemaining,
  paymentDate,
  txnId,
  lineItems,
  onCollect,
  onCancel,
}: ManagerFinanceCollectFeeReceiptPreviewProps) {
  const tManagerUi = useTranslations('manager.manager_collect_fee.ui');
  const { formatCurrency, toMinorUnits, formatDate } = useManagerCollectFeeFormatting();
  const activeUser = getCurrentUser('manager');
  const brandName = (typeof activeUser?.libraryName === 'string' && activeUser.libraryName.trim())
    || (typeof activeUser?.branchName === 'string' && activeUser.branchName.trim())
    || 'Library Receipt';
  const isDraftReceipt = !receiptNumber || receiptNumber === 'PENDING';
  const displayReceiptNumber = isDraftReceipt ? 'Draft (pending submit)' : receiptNumber;
  const isDisabled = !isCollectAvailable || !selectedStudent || total <= 0 || (mode !== 'cash' && !txnId?.trim()) || isSubmitting;

  const handleSendReceiptWhatsApp = () => {
    if (!selectedStudent) return;
    const targetPhone = normalizeCollectFeePhone(selectedStudent.phone);
    if (!targetPhone) {
      toast.error(tManagerUi('toast_invalid_phone'), { id: 'collect-fee-wa-invalid' });
      return;
    }
    const formattedTotal = total > 0 ? formatCurrency(toMinorUnits(total)) : formatCollectFeeInr(0);
    const activeDate = paymentDate ? formatDate(paymentDate) : formatDate(formatCollectFeeIstIsoDate(new Date()));
    const rawMessage = tManagerUi('wa_receipt_message', {
      name: selectedStudent.name,
      receiptNumber: displayReceiptNumber,
      smartId: selectedStudent.smartId,
      total: formattedTotal,
      items: `  • ${collectionTypeLabel} (${feeCategory})`,
      mode: `${modeLabels[mode] || mode}${txnId ? ` (Ref: ${txnId})` : ''}`,
      cycle: billingPeriod || billingMonth ? `\n• ${tManagerUi('billing_period_label')}: ${billingPeriod || billingMonth}` : '',
      date: activeDate,
    });
    const text = encodeURIComponent(rawMessage);
    const popup = window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    recordManualWhatsappDispatch({
      recipientPhone: targetPhone,
      messageContent: rawMessage,
      messageType: 'receipt',
    });
    toast.success(
      tManagerUi('toast_wa_receipt_opened_masked', {
        name: selectedStudent.name,
        maskedPhone: maskManagerCollectFeePhone(selectedStudent.phone),
      }),
      { id: 'collect-fee-wa-receipt' },
    );
  };

  return (
    <div className="lg:col-span-2 flex flex-col items-center lg:items-start w-full">
      <div className="fin-receipt-preview w-full max-w-[340px] mx-auto lg:mx-0" data-testid="manager-finance-collect-preview">
        <div className="fin-receipt-thermal">
          <div className="fin-receipt-zigzag fin-receipt-zigzag--top">
            {Array.from({ length: 20 }, (_, i) => `receipt-top-tooth-${i + 1}`).map((dotId) => (
              <div key={dotId} className="fin-receipt-zigzag-dot" />
            ))}
          </div>
          <div className="fin-receipt-body">
            <div className="fin-receipt-logo-circle">
              <BookOpen size={28} className="fin-receipt-accent-icon" aria-hidden="true" />
            </div>
            <p className="fin-receipt-brand">{brandName}</p>
            <p className="fin-receipt-title">{tManagerUi('payment_receipt')}</p>
            <p className="text-xs text-text-secondary mt-0.5">{tManagerUi('official_voucher_subtitle')}</p>
            <p className="sr-only" data-testid="manager-finance-receipt-preview-disclaimer" role="status">
              {tManagerUi('receipt_preview_not_proof_of_payment')}
            </p>
            <div className="fin-receipt-id-box mt-6">
              <p className="fin-receipt-id-label">{tManagerUi('receipt_number_37553f')}</p>
              <p className="fin-receipt-id-value" suppressHydrationWarning>{displayReceiptNumber}</p>
            </div>
            <div className="space-y-2.5 text-left mb-6 text-xs">
              {[
                { label: tManagerUi('date'), value: paymentDate ? formatDate(paymentDate) : formatDate(formatCollectFeeIstIsoDate(new Date())) },
                { label: tManagerUi('student'), value: selectedStudent?.name || '—' },
                { label: tManagerUi('smart_id'), value: selectedStudent?.smartId || '—' },
                { label: tManagerUi('phone_label'), value: selectedStudent ? maskManagerCollectFeePhone(selectedStudent.phone) : '—' },
                { label: tManagerUi('purpose_label'), value: collectionTypeLabel },
                { label: tManagerUi('fee_category_label'), value: feeCategory },
                ...(billingPeriod || billingMonth ? [{ label: tManagerUi('billing_period_label'), value: billingPeriod || billingMonth || '—' }] : []),
                ...(nextDueDate ? [{ label: tManagerUi('next_due_date_label'), value: nextDueDate }] : []),
                { label: tManagerUi('payment_mode_23b35c'), value: `${modeLabels[mode]}${txnId ? ` (${txnId})` : ''}` },
                { label: tManagerUi('collected_by_898bb0'), value: collectedBy },
              ].map((row) => (
                <div key={row.label} className="flex justify-between items-baseline gap-2">
                  <span className="fin-receipt-row-label shrink-0">{row.label}</span>
                  <span className="fin-receipt-row-value text-right truncate max-w-[170px]" suppressHydrationWarning title={row.value}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
            {lineItems && lineItems.length > 0 && (
              <div className="space-y-1 py-2 my-2 border-y border-dashed border-border text-xs">
                <p className="font-bold text-text-secondary uppercase tracking-wider text-xs">{tManagerUi('itemized_items_label')}</p>
                {lineItems.map((item) => (
                  <div key={item.id} className="flex justify-between items-center text-text-secondary">
                    <span>{item.label}</span>
                    <span className="font-semibold text-text-primary">{formatCollectFeeInr(item.amount)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="fin-receipt-dashed-line">
              <p className="fin-receipt-total-label">{tManagerUi('total_amount')}</p>
              <p className="fin-receipt-total-amount">{total > 0 ? formatCurrency(toMinorUnits(total)) : formatCurrency(0)}</p>
            </div>
            {balanceRemaining !== undefined && balanceRemaining > 0 ? (
              <div className="bg-warning-bg border border-border rounded px-2.5 py-1.5 my-2 text-center text-xs text-warning-text font-medium">
                {tManagerUi('partial_payment_balance', { amount: formatCurrency(balanceRemaining) })}
              </div>
            ) : selectedStudent && total > 0 ? (
              <div className="bg-success-bg border border-border rounded px-2.5 py-1.5 my-2 text-center text-xs text-success-text font-medium">
                {tManagerUi('full_paid_billing_period')}
              </div>
            ) : null}
            <button
              type="button"
              className={`fin-receipt-paid-badge w-full border-0 motion-safe:transition-all motion-safe:duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                isDisabled ? 'fin-receipt-paid-badge--disabled cursor-not-allowed' : 'bg-success text-on-success cursor-pointer'
              }`}
              data-testid="manager-finance-collect-submit"
              onClick={onCollect}
              disabled={isDisabled}
            >
              {isSubmitting ? (
                <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />
              ) : isCollectAvailable ? (
                <CheckCircle size={16} className={isDisabled ? 'text-text-secondary' : 'text-on-success'} aria-hidden="true" />
              ) : (
                <AlertCircle size={16} className="text-text-secondary" aria-hidden="true" />
              )}
              <span className={`fin-receipt-paid-text ${isDisabled ? 'text-text-secondary' : 'text-on-success'}`}>
                {isSubmitting ? tManagerUi('processing_272bc0') : isCollectAvailable ? tManagerUi('received_by_manager') : tManagerUi('collection_unavailable')}
              </span>
            </button>
            <p className="fin-input-hint text-text-secondary text-center text-xs" role="status">
              {tManagerUi('receipt_verified_note')}
            </p>
            <p className="fin-receipt-footer-quote">{tManagerUi('knowledge_is_the_best_investment')}</p>
            <p className="fin-receipt-footer-thanks">{tManagerUi('thank_you_see_you_again')}</p>
          </div>
          <div className="fin-receipt-zigzag fin-receipt-zigzag--bottom">
            {Array.from({ length: 20 }, (_, i) => `receipt-bottom-tooth-${i + 1}`).map((dotId) => (
              <div key={dotId} className="fin-receipt-zigzag-dot" />
            ))}
          </div>
        </div>
        <div className="space-y-3 mt-4">
          {selectedStudent && (
            <button
              type="button"
              onClick={handleSendReceiptWhatsApp}
              className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-success-bg text-success-text border border-border motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title={tManagerUi('btn_send_receipt_wa')}
            >
              <MessageSquare size={15} className="fin-receipt-wa-icon" aria-hidden="true" />
              <span>{tManagerUi('btn_send_receipt_wa')}</span>
            </button>
          )}
          <button
            type="button"
            className="fin-receipt-btn-secondary flex items-center justify-center gap-2 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            onClick={onCancel}
          >
            <X size={16} aria-hidden="true" /> {tManagerUi('cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
