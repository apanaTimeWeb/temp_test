'use client';
// RESPONSIBILITY: Render the members new admission admission payment section with dynamic shift-based plan pricing.
import {
  ManagerMembersNewAdmissionPartialPromiseCard,
  ManagerMembersNewAdmissionPaymentStructureSelector,
  ManagerMembersNewAdmissionSecurityDepositCard,
} from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionPaymentDetailsCards';
import { MANAGER_ADMISSION_PAYMENT_MODE_OPTIONS } from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission_options';
import type { ManagerMembersNewAdmissionAdmissionPaymentSectionProps } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import { formatAdmissionInr } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import { IndianRupee, Lock, MessageSquare, Tag } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type { ManagerMembersNewAdmissionAdmissionPaymentSectionProps };

export function ManagerMembersNewAdmissionAdmissionPaymentSection({
  register,
  errors,
  setValue,
  watch,
  planOptions,
  effectiveMonthlyRate = 0,
  finalPayable = 0,
  watchedLocker,
  couponStatus = 'idle',
  couponMessage = null,
  appliedCouponCode = null,
  onApplyCoupon,
  onClearCoupon,
  defaultRegistrationFee,
  defaultSecurityDeposit,
  lockerPolicySecurityDeposit,
  durationDays = 30,
  selectedPlanLabel,
  maxManualDiscount,
}: ManagerMembersNewAdmissionAdmissionPaymentSectionProps) {
  const hasConfiguredRegFee = typeof defaultRegistrationFee === 'number' && Number.isFinite(defaultRegistrationFee) && defaultRegistrationFee > 0;
  const stdRegFee = hasConfiguredRegFee ? Math.max(0, Number(defaultRegistrationFee.toFixed(2))) : 0;
  const tManagerUi = useTranslations('manager.manager_new_admission.ui');
  const watchedPlan = watch ? watch('plan') : '';
  const watchedCouponCode = watch ? watch('couponCode') : '';
  const watchedPaymentMode = watch ? watch('paymentMode') : '';
  const watchedPaymentType = (watch ? watch('paymentType') : 'full') || 'full';
  const watchedAmountPaid = watch ? watch('amountPaid') : '';
  const watchedSecurityDeposit = watch ? watch('securityDeposit') : '';
  const watchedRegFee = watch ? watch('registrationFee') : '';
  const watchedManualDiscount = watch ? watch('manualDiscount') : '';
  const currentRegFee = watchedRegFee && watchedRegFee.trim() !== '' ? Number(watchedRegFee) : stdRegFee;
  const isRegFeeReduced = typeof defaultRegistrationFee === 'number' && defaultRegistrationFee > 0 && Number.isFinite(currentRegFee) && currentRegFee < defaultRegistrationFee;
  const manualDiscountExceedsCap = typeof maxManualDiscount === 'number' && Number.isFinite(Number(watchedManualDiscount)) && Number(watchedManualDiscount) > maxManualDiscount;

  const totalDue = finalPayable || 0;
  const currentPaid = Number(watchedAmountPaid) || 0;
  const balanceDue = Math.max(0, totalDue - currentPaid);
  const displayPlanText = selectedPlanLabel || (watchedPlan && watchedPlan !== '__MANUAL__' ? watchedPlan : `Manual / Without Plan (${durationDays} days)`);

  return (
    <section className="mgr-card" aria-labelledby="manager-students-admission-payment">
      <div className="mgr-card-header">
        <div className="mgr-section-number">04</div>
        <div>
          <h2 id="manager-students-admission-payment" className="mgr-section-title">{tManagerUi('fee_payment')}</h2>
          {effectiveMonthlyRate > 0 && (
            <p className="text-xs text-primary-text font-medium flex items-center gap-1 mt-0.5">
              <IndianRupee size={13} />
              <span>Dynamic Plan Rates calculated from Shift Base: <strong>{`${formatAdmissionInr(effectiveMonthlyRate)} / mo`}</strong></span>
            </p>
          )}
        </div>
      </div>
      <div className="mgr-card-body">
        <div className="mgr-form-grid">
          <div className="mgr-form-field">
            <label className="mgr-label flex items-center justify-between gap-2" htmlFor="admission-plan-summary">
              <span>{tManagerUi('subscription_plan')}</span>
              <a href="#manager-admission-plan-mode-title" className="text-xs font-semibold text-primary-text hover:underline shrink-0">
                Change at top
              </a>
            </label>
            <div className="mgr-input-icon-wrap">
              <Lock size={16} strokeWidth={2} className="mgr-input-icon text-text-secondary" aria-hidden="true" />
              <input
                id="admission-plan-summary"
                type="text"
                readOnly
                value={displayPlanText}
                aria-invalid={Boolean(errors.plan)}
                aria-describedby={errors.plan ? 'admission-plan-error' : undefined}
                className="mgr-input mgr-input-with-icon bg-floating cursor-not-allowed text-xs font-semibold text-text-primary"
              />
            </div>
            {errors.plan && <p id="admission-plan-error" className="mgr-error text-danger text-xs mt-1" role="alert">{errors.plan.message}</p>}
          </div>

          <div className="mgr-form-field">
            <div className="flex items-center justify-between mb-1">
              <label className="mgr-label !mb-0" htmlFor="admission-reg-fee">
                Registration Fee <span className="text-text-secondary font-normal text-xs">(One-Time)</span>
              </label>
              <div className="flex items-center gap-1.5 text-xs">
                {hasConfiguredRegFee && (
                  <button type="button" onClick={() => { setValue?.('registrationFee', String(stdRegFee), { shouldValidate: true, shouldDirty: true }); setValue?.('waiveRegistrationFee', false, { shouldDirty: true }); }} className="px-1.5 py-0.5 rounded bg-surface border border-border text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer">
                    {`${formatAdmissionInr(stdRegFee)} Standard`}
                  </button>
                )}
                <button type="button" onClick={() => { setValue?.('registrationFee', '0', { shouldValidate: true, shouldDirty: true }); setValue?.('waiveRegistrationFee', true, { shouldDirty: true }); }} className="px-1.5 py-0.5 rounded bg-surface border border-border text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer">
                  {`${formatAdmissionInr(0)} Waived`}
                </button>
              </div>
            </div>
            <div className="mgr-input-icon-wrap">
              <IndianRupee size={18} strokeWidth={2} className="mgr-input-icon text-text-secondary" />
              <input id="admission-reg-fee" {...register('registrationFee')} type="number" min="0" step="0.01" inputMode="decimal" onKeyDown={(e) => { if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }} className="mgr-input mgr-input-with-icon" placeholder={String(stdRegFee)} />
            </div>
            {isRegFeeReduced && (
              <label htmlFor="admission-reg-waiver" className="mt-2 flex items-start gap-2 rounded-lg border border-warning bg-warning-bg px-2.5 py-2 text-xs text-warning-text cursor-pointer">
                <input id="admission-reg-waiver" type="checkbox" {...register('waiveRegistrationFee')} className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Confirm explicit registration fee waiver (below configured default {formatAdmissionInr(defaultRegistrationFee ?? stdRegFee)}).</span>
              </label>
            )}
          </div>

          <ManagerMembersNewAdmissionSecurityDepositCard
            register={register}
            setValue={setValue}
            watchedSecurityDeposit={watchedSecurityDeposit || ''}
            watchedLocker={watchedLocker}
            defaultSecurityDeposit={defaultSecurityDeposit}
            lockerPolicySecurityDeposit={lockerPolicySecurityDeposit}
          />

          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-coupon">Coupon Code <span className="text-text-secondary font-normal text-xs">(Optional)</span></label>
            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
              <div className="mgr-input-icon-wrap flex-1 min-w-0">
                <Tag size={18} strokeWidth={2} className="mgr-input-icon text-text-secondary" />
                <input
                  maxLength={40}
                  id="admission-coupon"
                  {...register('couponCode')}
                  type="text"
                  className="mgr-input mgr-input-with-icon uppercase"
                  placeholder="e.g. DIS-100 / FESTIVE"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onApplyCoupon?.()}
                  disabled={!onApplyCoupon || couponStatus === 'applying' || !(watchedCouponCode ?? '').trim()}
                  className="min-h-11 px-3 py-2 rounded-lg text-xs font-semibold border border-primary bg-primary-subtle text-primary-text hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors cursor-pointer"
                >
                  {couponStatus === 'applying' ? 'Checking...' : appliedCouponCode ? 'Re-apply' : 'Apply'}
                </button>
                {appliedCouponCode && onClearCoupon && (
                  <button
                    type="button"
                    onClick={onClearCoupon}
                    className="min-h-11 px-3 py-2 rounded-lg text-xs font-semibold border border-border bg-surface text-text-secondary hover:text-danger-text hover:border-danger motion-safe:transition-colors cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            {couponMessage && (
              <p
                role="status"
                className={`text-xs mt-1.5 font-medium ${couponStatus === 'applied' ? 'text-success-text' : couponStatus === 'invalid' ? 'text-danger-text' : 'text-text-secondary'}`}
              >
                {couponMessage}
              </p>
            )}
          </div>

          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-discount">{tManagerUi('manual_discount')} <span className="text-text-secondary font-normal text-xs">(Optional)</span></label>
            <div className="mgr-input-icon-wrap">
              <IndianRupee size={18} strokeWidth={2} className="mgr-input-icon" />
              <input id="admission-discount" {...register('manualDiscount')} type="number" min="0" step="0.01" inputMode="decimal" max={typeof maxManualDiscount === 'number' ? maxManualDiscount : undefined} onKeyDown={(e) => { if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }} className="mgr-input mgr-input-with-icon" placeholder="0" />
            </div>
            {manualDiscountExceedsCap && (
              <p className="text-warning-text text-xs mt-1" role="status">
                {`Combined manual + coupon discount cannot exceed gross payable. Max manual discount: ${formatAdmissionInr(maxManualDiscount ?? 0)}.`}
              </p>
            )}
            {errors.manualDiscount && <p className="mgr-error text-danger text-xs mt-1" role="alert">{errors.manualDiscount.message}</p>}
          </div>

          <ManagerMembersNewAdmissionPaymentStructureSelector
            setValue={setValue}
            watchedPaymentType={watchedPaymentType}
            finalPayable={finalPayable}
          />

          <div className="mgr-form-field">
            <label className="mgr-label mgr-label-required" htmlFor="admission-payment-mode">{tManagerUi('payment_mode_23b35c')}</label>
            <SearchableCombobox
              id="admission-payment-mode"
              options={MANAGER_ADMISSION_PAYMENT_MODE_OPTIONS}
              value={watchedPaymentMode}
              onChange={(val) => setValue?.('paymentMode', val, { shouldValidate: true, shouldDirty: true })}
              placeholder="Select Payment Mode..."
              searchPlaceholder="Cash or UPI..."
              aria-invalid={Boolean(errors.paymentMode)}
              aria-describedby={errors.paymentMode ? 'admission-payment-mode-error' : undefined}
            />
            {errors.paymentMode && <p id="admission-payment-mode-error" className="mgr-error text-danger text-xs mt-1" role="alert">{errors.paymentMode.message}</p>}
          </div>

          <div className="mgr-form-field">
            <div className="flex items-center justify-between mb-1">
              <label className="mgr-label !mb-0 mgr-label-required" htmlFor="admission-amount">
                {watchedPaymentType === 'partial' ? 'Token / Amount Paid Today' : tManagerUi('amount_paid_now')}
              </label>
              {watchedPaymentType === 'partial' && (
                <div className="flex items-center gap-1 text-xs">
                  <button type="button" onClick={() => setValue?.('amountPaid', '500', { shouldValidate: true, shouldDirty: true })} className="px-1.5 py-0.5 rounded bg-surface border border-border text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer">
                    {formatAdmissionInr(500)}
                  </button>
                  <button type="button" onClick={() => setValue?.('amountPaid', '1000', { shouldValidate: true, shouldDirty: true })} className="px-1.5 py-0.5 rounded bg-surface border border-border text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer">
                    {formatAdmissionInr(1000)}
                  </button>
                  <button type="button" onClick={() => setValue?.('amountPaid', String(Math.round((finalPayable || 0) / 2)), { shouldValidate: true, shouldDirty: true })} className="px-1.5 py-0.5 rounded bg-surface border border-border text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer">
                    50%
                  </button>
                </div>
              )}
            </div>
            <div className="mgr-input-icon-wrap">
              <IndianRupee size={18} strokeWidth={2} className="mgr-input-icon" />
              <input id="admission-amount" {...register('amountPaid')} type="number" min="0" step="0.01" inputMode="decimal" onKeyDown={(e) => { if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }} className={`mgr-input mgr-input-with-icon${errors.amountPaid ? ' mgr-input-error' : ''}`} aria-invalid={Boolean(errors.amountPaid)} placeholder="1000" />
            </div>
            {errors.amountPaid && <p className="mgr-error text-danger text-xs mt-1" role="alert">{errors.amountPaid.message}</p>}
          </div>

          {watchedPaymentType === 'partial' && (
            <ManagerMembersNewAdmissionPartialPromiseCard
              register={register}
              setValue={setValue}
              balanceDue={balanceDue}
              currentPaid={currentPaid}
              totalDue={totalDue}
            />
          )}

          <div className="mgr-form-field mgr-form-field-full">
            <label className="mgr-label" htmlFor="admission-remarks">
              Remarks / Special Notes <span className="text-text-secondary font-normal text-xs">(Optional)</span>
            </label>
            <div className="mgr-input-icon-wrap">
              <MessageSquare size={18} strokeWidth={2} className="mgr-input-icon text-text-secondary" />
              <input maxLength={255} id="admission-remarks" {...register('remarks')} type="text" className="mgr-input mgr-input-with-icon" placeholder="e.g. Student requested quiet corner near window, fee paid in full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
