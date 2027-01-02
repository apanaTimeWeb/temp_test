'use client';

import type { ManagerFinanceCollectFeeMode, ManagerFinanceCollectFeeStudent } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';
import { formatCollectFeeInr } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeUtilities';
import { AlertTriangle, Calendar, CheckCircle, IndianRupee, UserCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerFinanceCollectFeePaymentInputsProps {
  paymentDate?: string;
  todayDateStr: string;
  isFuturePaymentDate: boolean;
  amount: string;
  isAmountInvalid: boolean;
  amountError?: string;
  selectedStudent: ManagerFinanceCollectFeeStudent | null;
  studentDueMajor: number;
  studentDuePaise: number;
  targetReconciliationAmount: number;
  total: number;
  isPartialPayment: boolean;
  isFullPayment: boolean;
  isAdvancePayment: boolean;
  remainingDuePaise: number;
  promisedDate?: string;
  collectionType: string;
  mode: ManagerFinanceCollectFeeMode;
  txnId: string;
  isTxnIdMissing: boolean;
  txnIdError?: string;
  isSubmitted: boolean;
  collectedBy: string;
  labels: {
    amountLabel: string;
    transactionId: string;
    collectedBy: string;
  };
  formatCurrency: (n: number) => string;
  toMinorUnits: (n: number) => number;
  onPaymentDateChange: (val: string) => void;
  onPromisedDateChange?: (val: string) => void;
  onAmountChange: (val: string) => void;
  onTxnIdChange: (val: string) => void;
  onCollectedByChange: (val: string) => void;
}

export default function ManagerFinanceCollectFeePaymentInputs({
  paymentDate,
  todayDateStr,
  isFuturePaymentDate,
  amount,
  isAmountInvalid,
  amountError,
  selectedStudent,
  studentDueMajor,
  studentDuePaise,
  targetReconciliationAmount,
  total,
  isPartialPayment,
  isFullPayment,
  isAdvancePayment,
  remainingDuePaise,
  promisedDate,
  collectionType,
  mode,
  txnId,
  isTxnIdMissing,
  txnIdError,
  isSubmitted,
  collectedBy,
  labels,
  formatCurrency,
  toMinorUnits,
  onPaymentDateChange,
  onPromisedDateChange,
  onAmountChange,
  onTxnIdChange,
  onCollectedByChange,
}: ManagerFinanceCollectFeePaymentInputsProps) {
  const tManagerUi = useTranslations('manager.manager_collect_fee.ui');
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="fin-label flex items-center gap-1.5" htmlFor="manager-collect-fee-payment-date">
            <Calendar size={13} className="fin-icon-muted" />
            <span>{tManagerUi('payment_date_label')}</span>
            <span className="fin-text-danger">*</span>
          </label>
          <input name="manager_collect_fee_payment_date"
            id="manager-collect-fee-payment-date"
            type="date"
            max={todayDateStr}
            className={`fin-input w-full mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${isFuturePaymentDate ? 'border-danger' : ''}`}
            value={paymentDate || todayDateStr}
            onChange={(e) => onPaymentDateChange(e.target.value)}
          />
          {isFuturePaymentDate && (
            <p className="fin-input-hint fin-text-danger mt-1 text-xs" role="alert">
              {tManagerUi('err_future_date')}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="fin-label" htmlFor="rbg4-managerfinancecollectfeepage-137">
              {labels.amountLabel} <span className="fin-text-danger">*</span>
            </label>
            <span className="text-xs text-primary-text font-medium">
              {collectionType === 'dues'
                ? tManagerUi('auto_filled_due')
                : collectionType === 'monthly'
                  ? tManagerUi('auto_filled_cycle')
                  : collectionType === 'fine'
                    ? tManagerUi('settles_fine_only')
                    : labels.amountLabel}
            </span>
          </div>
          <div className="relative mt-1">
            <IndianRupee size={14} className="absolute left-3 top-1/2 -translate-y-1/2 fin-icon-muted" />
            <input name="rbg4_managerfinancecollectfeepage_137"
              id="rbg4-managerfinancecollectfeepage-137"
              type="number"
              min={collectionType === 'fine' ? '0' : '0.01'}
              step="0.01"
              className={`fin-input fin-input--pl8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${amountError || (amount !== '' && isAmountInvalid) ? 'border-danger' : ''}`}
              placeholder="0.00"
              value={amount}
              aria-invalid={Boolean(amountError || (amount !== '' && isAmountInvalid))}
              aria-describedby={amountError ? 'manager-collect-fee-amount-error' : undefined}
              onChange={(e) => onAmountChange(e.target.value)}
            />
          </div>
          {amountError && (
            <p id="manager-collect-fee-amount-error" className="fin-input-hint fin-text-danger mt-1 text-xs" role="alert">
              {amountError}
            </p>
          )}
          {!amountError && amount !== '' && isAmountInvalid && (
            <p className="fin-input-hint fin-text-danger mt-1 text-xs" role="alert">
              {tManagerUi('amount_gt_zero', { amount: formatCollectFeeInr(0, true) })}
            </p>
          )}
        </div>
      </div>

      {selectedStudent && (studentDueMajor > 0 || total > 0) && (
        <div className="p-3 rounded-lg border text-xs space-y-1.5 motion-safe:transition-colors bg-card border-border">
          <div className="flex justify-between items-center text-text-secondary">
            <span>
              {tManagerUi('target_due_fee_label')}{' '}
              <span className="font-semibold text-danger">
                {formatCurrency(studentDuePaise > 0 ? studentDuePaise : toMinorUnits(targetReconciliationAmount))}
              </span>
            </span>
            <span>
              {tManagerUi('amount_paying_label')} <span className="font-semibold text-text-primary">{formatCollectFeeInr(total)}</span>
            </span>
          </div>
          {(isPartialPayment || (collectionType === 'partial' && remainingDuePaise > 0)) && (
            <div className="space-y-2">
              <div className="text-warning font-medium flex items-center gap-1.5">
                <AlertTriangle size={13} className="shrink-0" />
                <span>{tManagerUi('partial_payment_remaining', { amount: formatCurrency(remainingDuePaise) })}</span>
              </div>
              {remainingDuePaise > 0 && onPromisedDateChange && (
                <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-2">
                  <label htmlFor="manager-collect-fee-promised-date" className="text-xs font-medium text-text-secondary shrink-0">
                    {tManagerUi('promised_date_optional')}
                  </label>
                  <input
                    id="manager-collect-fee-promised-date"
                    name="promisedDate"
                    type="date"
                    min={todayDateStr}
                    value={promisedDate ?? ''}
                    onChange={(e) => onPromisedDateChange(e.target.value)}
                    className="fin-input text-xs min-h-11 sm:w-44 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  />
                </div>
              )}
            </div>
          )}
          {isFullPayment && (
            <div className="text-success font-medium flex items-center gap-1.5">
              <CheckCircle size={13} className="shrink-0" />
              <span>{tManagerUi('full_settlement_cleared', { amount: formatCurrency(studentDuePaise) })}</span>
            </div>
          )}
          {isAdvancePayment && (
            <div className="text-info font-medium">
              {tManagerUi('advance_payment_credited', { amount: formatCollectFeeInr(total - studentDueMajor) })}
            </div>
          )}
        </div>
      )}

      {mode !== 'cash' && (
        <div>
          <label className="fin-label flex items-center justify-between" htmlFor="rbg4-managerfinancecollectfeepage-155">
            <span>
              {labels.transactionId} <span className="fin-text-danger">*</span>
            </span>
            <span className="text-xs text-text-secondary">{tManagerUi('mandatory_for_mode', { mode: mode.toUpperCase() })}</span>
          </label>
          <input name="rbg4_managerfinancecollectfeepage_155"
            maxLength={100}
            id="rbg4-managerfinancecollectfeepage-155"
            className={`fin-input w-full mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${isTxnIdMissing && (isSubmitted || txnId !== '') ? 'border-danger bg-danger-bg' : ''}`}
            placeholder={
              mode === 'upi'
                ? 'Enter UPI UTR / Txn Reference (e.g. 425123456789)'
                : mode === 'card'
                  ? 'Enter POS Authorization Code / Slip No.'
                  : 'Enter IMPS / NEFT / RTGS Reference Number'
            }
            value={txnId}
            aria-invalid={isTxnIdMissing}
            aria-describedby={txnIdError || isTxnIdMissing ? 'manager-collect-fee-txnid-error' : undefined}
            onChange={(e) => onTxnIdChange(e.target.value)}
          />
          {(txnIdError || isTxnIdMissing) && (
            <p id="manager-collect-fee-txnid-error" className="fin-input-hint fin-text-danger mt-1 text-xs" role="alert">
              {txnIdError}
            </p>
          )}
        </div>
      )}

      <div>
        <label className="fin-label" htmlFor="rbg4-managerfinancecollectfeepage-collected-by">
          {labels.collectedBy} <span className="fin-text-danger">*</span>
        </label>
        <div className="relative mt-1">
          <UserCheck size={14} className="absolute left-3 top-1/2 -translate-y-1/2 fin-icon-muted" />
          <input name="rbg4_managerfinancecollectfeepage_collec"
            maxLength={100}
            id="rbg4-managerfinancecollectfeepage-collected-by"
            type="text"
            className="fin-input fin-input--pl8"
            placeholder={tManagerUi('collector_name_placeholder')}
            value={collectedBy}
            onChange={(e) => onCollectedByChange(e.target.value)}
          />
        </div>
      </div>
    </>
  );
}
