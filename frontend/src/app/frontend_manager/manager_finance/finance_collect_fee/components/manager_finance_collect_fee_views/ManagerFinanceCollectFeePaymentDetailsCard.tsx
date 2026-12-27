'use client';

import ManagerFinanceCollectFeeDiscountsSection from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeeDiscountsSection';
import ManagerFinanceCollectFeePaymentInputs from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeePaymentInputs';
import {
  type ManagerFinanceCollectionType,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/constants/ManagerFinanceCollectFeeConstants';
import type { ReactNode } from 'react';
import type { CollectFeeStudentRecord } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeData';
import type { ManagerFinanceCollectFeeContractStatus } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeComponentTypes';
import type { ManagerFinanceCollectFeeMode } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';
import { IndianRupee, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerFinanceCollectFeePaymentDetailsCardProps {
  activeCollectionLabel: string;
  mode: ManagerFinanceCollectFeeMode;
  modeLabels: Record<ManagerFinanceCollectFeeMode, string>;
  paymentDate: string;
  todayDateStr: string;
  isFuturePaymentDate: boolean;
  amount: string;
  isAmountInvalid: boolean;
  amountError?: string;
  selectedStudent: CollectFeeStudentRecord | null;
  studentDueMajor: number;
  studentDuePaise: number;
  targetReconciliationAmount: number;
  total: number;
  isPartialPayment: boolean;
  isFullPayment: boolean;
  isAdvancePayment: boolean;
  remainingDuePaise: number;
  promisedDate?: string;
  collectionType: ManagerFinanceCollectionType;
  txnId: string;
  isTxnIdMissing: boolean;
  txnIdError?: string;
  isSubmitted: boolean;
  collectedBy: string;
  couponCode: string;
  couponStatus: ManagerFinanceCollectFeeContractStatus;
  couponFeedback?: string | null;
  lateFee: string;
  lateFeeOverride: boolean;
  remark: string;
  isSubmitting: boolean;
  isSubmitDisabled: boolean;
  formatCurrency: (minorUnits: number) => string;
  toMinorUnits: (major: number) => number;
  onPaymentDateChange: (v: string) => void;
  onPromisedDateChange?: (v: string) => void;
  onAmountChange: (v: string) => void;
  onTxnIdChange: (v: string) => void;
  onCollectedByChange: (v: string) => void;
  onCouponCodeChange: (v: string) => void;
  onApplyCoupon: () => void;
  onClearCoupon?: () => void;
  onLateFeeChange: (v: string) => void;
  onLateFeeOverrideChange: (v: boolean) => void;
  onRemarkChange: (v: string) => void;
  onCollect: () => void;
  children?: ReactNode;
}

export function ManagerFinanceCollectFeePaymentDetailsCard(props: ManagerFinanceCollectFeePaymentDetailsCardProps) {
  const tManagerUi = useTranslations('manager.manager_collect_fee.ui');

  return (
    <div className="fin-card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <p className="fin-section-label">{tManagerUi('payment_details')}</p>
        <span className="text-xs text-text-secondary font-medium">
          Mode: <strong className="text-text-primary">{props.activeCollectionLabel}</strong>
        </span>
      </div>
      {props.children}
      <ManagerFinanceCollectFeePaymentInputs
        paymentDate={props.paymentDate}
        todayDateStr={props.todayDateStr}
        isFuturePaymentDate={props.isFuturePaymentDate}
        amount={props.amount}
        isAmountInvalid={props.isAmountInvalid}
        amountError={props.amountError}
        selectedStudent={props.selectedStudent}
        studentDueMajor={props.studentDueMajor}
        studentDuePaise={props.studentDuePaise}
        targetReconciliationAmount={props.targetReconciliationAmount}
        total={props.total}
        isPartialPayment={props.isPartialPayment}
        isFullPayment={props.isFullPayment}
        isAdvancePayment={props.isAdvancePayment}
        remainingDuePaise={props.remainingDuePaise}
        promisedDate={props.promisedDate}
        collectionType={props.collectionType}
        mode={props.mode}
        txnId={props.txnId}
        isTxnIdMissing={props.isTxnIdMissing}
        txnIdError={props.txnIdError}
        isSubmitted={props.isSubmitted}
        collectedBy={props.collectedBy}
        formatCurrency={props.formatCurrency}
        toMinorUnits={props.toMinorUnits}
        onPaymentDateChange={props.onPaymentDateChange}
        onPromisedDateChange={props.onPromisedDateChange}
        onAmountChange={props.onAmountChange}
        onTxnIdChange={props.onTxnIdChange}
        onCollectedByChange={props.onCollectedByChange}
        labels={{
          amountLabel: tManagerUi('amount_43dc85'),
          transactionId: tManagerUi('transaction_id'),
          collectedBy: tManagerUi('collected_by_898bb0') || 'Collected By',
        }}
      />
      <ManagerFinanceCollectFeeDiscountsSection
        couponCode={props.couponCode}
        onCouponCodeChange={props.onCouponCodeChange}
        couponStatus={props.couponStatus}
        couponFeedback={props.couponFeedback}
        onApplyCoupon={props.onApplyCoupon}
        onClearCoupon={props.onClearCoupon}
        lateFee={props.lateFee}
        onLateFeeChange={props.onLateFeeChange}
        lateFeeOverride={props.lateFeeOverride}
        onLateFeeOverrideChange={props.onLateFeeOverrideChange}
        remark={props.remark}
        onRemarkChange={props.onRemarkChange}
        couponCodeLabel={tManagerUi('coupon_code')}
        enterCouponCodePlaceholder={tManagerUi('enter_coupon_code')}
        applyLabel={tManagerUi('apply')}
        couponValidationUnavailableText={tManagerUi('coupon_validation_unavailable_no_discount_has_been_appli_0e35b5')}
        lateFeeLabel={tManagerUi('late_fee')}
        overrideLabel={tManagerUi('override')}
        remarkOptionalLabel={tManagerUi('remark_optional')}
        anyNotesPlaceholder={tManagerUi('any_notes')}
      />
      <div className="pt-3 border-t border-border mt-4">
        <button
          type="button"
          onClick={props.onCollect}
          disabled={props.isSubmitting}
          className="fin-btn fin-btn-primary w-full py-3 text-sm font-bold flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
        >
          {props.isSubmitting ? <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <IndianRupee size={16} aria-hidden="true" />}
          <span>
            {props.isSubmitting
              ? 'Recording Fee Collection...'
              : `Collect ${props.activeCollectionLabel} (${props.formatCurrency(props.toMinorUnits(props.total))}) & Print Receipt`}
          </span>
        </button>
      </div>
    </div>
  );
}
