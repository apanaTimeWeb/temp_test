'use client';

import type { ManagerFinanceCollectFeeContractStatus } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeComponentTypes';
import { useTranslations } from 'next-intl';

export interface ManagerFinanceCollectFeeDiscountsSectionProps {
  couponCode: string;
  onCouponCodeChange: (code: string) => void;
  couponStatus: ManagerFinanceCollectFeeContractStatus;
  couponFeedback?: string | null;
  onApplyCoupon: () => void;
  onClearCoupon?: () => void;
  lateFee: string;
  onLateFeeChange: (val: string) => void;
  lateFeeOverride: boolean;
  onLateFeeOverrideChange: (override: boolean) => void;
  remark: string;
  onRemarkChange: (remark: string) => void;
  couponCodeLabel: string;
  enterCouponCodePlaceholder: string;
  applyLabel: string;
  couponValidationUnavailableText: string;
  lateFeeLabel: string;
  overrideLabel: string;
  remarkOptionalLabel: string;
  anyNotesPlaceholder: string;
}

export default function ManagerFinanceCollectFeeDiscountsSection({
  couponCode,
  onCouponCodeChange,
  couponStatus,
  couponFeedback,
  onApplyCoupon,
  onClearCoupon,
  lateFee,
  onLateFeeChange,
  lateFeeOverride,
  onLateFeeOverrideChange,
  remark,
  onRemarkChange,
  couponCodeLabel,
  enterCouponCodePlaceholder,
  applyLabel,
  couponValidationUnavailableText,
  lateFeeLabel,
  overrideLabel,
  remarkOptionalLabel,
  anyNotesPlaceholder,
}: ManagerFinanceCollectFeeDiscountsSectionProps) {
  const tManagerUi = useTranslations('manager.manager_collect_fee.ui');
  return (
    <>
      <div>
        <label className="fin-label" htmlFor="rbg4-managerfinancecollectfeepage-160">{couponCodeLabel}</label>
        <div className="flex gap-2 mt-1">
          <input name="rbg4_managerfinancecollectfeepage_160" maxLength={50}
            id="rbg4-managerfinancecollectfeepage-160"
            className="fin-input flex-1 uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            placeholder={enterCouponCodePlaceholder}
            value={couponCode}
            onChange={(e) => onCouponCodeChange(e.target.value)}
          />
          <button
            type="button"
            disabled={couponStatus === 'applying' || !couponCode.trim()}
            className="fin-badge fin-badge--neutral min-h-11 px-3 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
            onClick={onApplyCoupon}
          >
            {applyLabel}
          </button>
          {couponStatus === 'applied' && onClearCoupon && (
            <button
              type="button"
              onClick={onClearCoupon}
              className="fin-badge fin-badge--neutral min-h-11 px-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              aria-label={tManagerUi('remove_coupon_aria')}
            >
              ✕
            </button>
          )}
        </div>
        {couponStatus === 'applied' && couponFeedback && (
          <p className="fin-input-hint text-success-text mt-1 text-xs font-medium" role="status" data-testid="manager-finance-coupon-applied">
            {couponFeedback}
          </p>
        )}
        {couponStatus === 'invalid' && couponFeedback && (
          <p className="fin-input-hint fin-text-danger mt-1 text-xs font-medium" role="alert" data-testid="manager-finance-coupon-error">
            {couponFeedback}
          </p>
        )}
        {couponStatus === 'unavailable' && (
          <p className="fin-input-hint fin-text-warning" role="status" data-testid="manager-finance-coupon-contract-warning">
            {couponValidationUnavailableText}
          </p>
        )}
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label className="fin-label" htmlFor="manager-collect-fee-late-fee">{lateFeeLabel}</label>
          <label className="flex items-center gap-1 fin-text-xs cursor-pointer" htmlFor="manager-collect-fee-late-fee-override">
            <input
              id="manager-collect-fee-late-fee-override"
              name="lateFeeOverride"
              type="checkbox"
              checked={lateFeeOverride}
              onChange={(e) => onLateFeeOverrideChange(e.target.checked)}
            />
            {overrideLabel}
          </label>
        </div>
        <input name="manager_collect_fee_late_fee"
          id="manager-collect-fee-late-fee"
          type="number" min="0"
          className="fin-input w-full mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          value={lateFee}
          onChange={(e) => onLateFeeChange(e.target.value)}
          readOnly={!lateFeeOverride}
        />
      </div>
      <div>
        <label className="fin-label" htmlFor="rbg4-managerfinancecollectfeepage-178">{remarkOptionalLabel}</label>
        <textarea maxLength={255}
          id="rbg4-managerfinancecollectfeepage-178"
          name="remark"
          className="fin-textarea mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          rows={2}
          placeholder={anyNotesPlaceholder}
          value={remark}
          onChange={(e) => onRemarkChange(e.target.value)}
        />
      </div>
    </>
  );
}

