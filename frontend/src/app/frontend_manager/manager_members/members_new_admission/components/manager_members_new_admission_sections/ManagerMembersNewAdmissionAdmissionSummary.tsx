'use client';
// RESPONSIBILITY: Render the members new admission admission summary section of the components feature. It does not own backend persistence or cross-feature business logic.
// RESPONSIBILITY: Render the members new admission admission summary section of the components feature. It does not own backend persistence or cross-feature business logic.
import { useTranslations } from 'next-intl';

import { useManagerNewAdmissionFormatting } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionFormatting';

import { ButtonLoader } from '@/app/frontend_manager/components/ManagerLoader';
import { MANAGER_MEMBERS_NEW_ADMISSION_ROUTES } from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission.url_config';
import type { ManagerMembersNewAdmissionAdmissionSummaryProps } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import { CheckCircle } from 'lucide-react';
import Link from 'next/link';
export type { ManagerMembersNewAdmissionAdmissionSummaryProps };



export function ManagerMembersNewAdmissionAdmissionSummary({
  smartIdPreview,
  plan,
  shift,
  seat,
  locker,
  baseAmountMinor,
  discountMinor,
  totalPayableMinor,
  amountPaidMinor,
  currency,
  isSubmitting,
  canSubmit,
  pricingAvailable = false,
  breakdown,
}: ManagerMembersNewAdmissionAdmissionSummaryProps) {
  const tManagerUi = useTranslations('manager.manager_new_admission.ui');
  const { formatCurrency } = useManagerNewAdmissionFormatting();
  const balanceMinor = Math.max(0, totalPayableMinor - amountPaidMinor);
  return (
    <aside className="mgr-admission-summary">
      <div className="mgr-card mgr-admission-summary-card">
        <div className="mgr-card-header"><h2 className="mgr-section-title">{tManagerUi('admission_summary')}</h2></div>
        <div className="mgr-card-body">
          <div className="mgr-summary-rows">
            <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('smart_id')}</span><span className="mgr-smartid-chip">{smartIdPreview}</span></div>
            <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('plan_ae2f98')}</span><span className="mgr-summary-value">{plan || '—'}</span></div>
            <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('shift')}</span><span className="mgr-summary-value">{shift || '—'}</span></div>
            <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('seat_b90b32')}</span><span className="mgr-summary-value">{seat || '—'}</span></div>
            <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('locker')}</span><span className="mgr-summary-value">{locker || '—'}</span></div>
            {pricingAvailable ? <>
              <div className="mgr-summary-divider" />
              {breakdown && breakdown.length > 0 ? (
                <div className="space-y-1.5 py-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">Itemized Invoice</p>
                  {breakdown.map((item) => (
                    <div key={`${item.label}-${item.amount}`} className="flex items-center justify-between text-xs">
                      <span className="text-secondary">{item.label}</span>
                      <span className={item.isNegative ? 'mgr-text-warning font-semibold' : 'font-semibold text-primary'}>
                        {item.isNegative ? '− ' : ''}{formatCurrency(item.amount * 100, currency)}
                      </span>
                    </div>
                  ))}
                  <div className="mgr-summary-divider my-2" />
                </div>
              ) : (
                <>
                  <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('base_amount')}</span><span className="mgr-summary-value">{formatCurrency(baseAmountMinor, currency)}</span></div>
                  <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('discount')}</span><span className="mgr-text-warning">− {formatCurrency(discountMinor, currency)}</span></div>
                </>
              )}
              <div className="mgr-summary-total-row"><span className="mgr-summary-total-label">{tManagerUi('total_payable')}</span><span className="mgr-summary-total-value">{formatCurrency(totalPayableMinor, currency)}</span></div>
              <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('paid_now')}</span><span className="mgr-text-success">{formatCurrency(amountPaidMinor, currency)}</span></div>
              {balanceMinor > 0 && (
                <div className="mgr-summary-row">
                  <span className="mgr-summary-label">{tManagerUi('balance_due')}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="mgr-text-danger">{formatCurrency(balanceMinor, currency)}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                      Auto Promise
                    </span>
                  </div>
                </div>
              )}
            </> : <p className="mgr-input-hint text-xs text-secondary mt-2" role="status">Select plan, shift, and seat to compute admission invoice</p>}
          </div>
          <div className="mgr-summary-actions">
            {/* Guard against raw window.confirm; cancel uses structured route navigation */}
            {/* BUG-27: Clear button label regardless of validation state; proper disabled state */}
            <button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              title={!canSubmit ? 'Please complete all required fields (Name, Phone, Gender, Shift, Seat, Plan, Amount)' : undefined}
              aria-label={isSubmitting ? 'Confirming Admission' : 'Confirm Admission'}
              className={`mgr-btn-primary mgr-btn-full flex items-center justify-center gap-2${!canSubmit || isSubmitting ? ' cursor-not-allowed opacity-50' : ''}`}
            >
              {isSubmitting ? <ButtonLoader icon="user-check" /> : <CheckCircle size={18} strokeWidth={2} />}
              {isSubmitting ? tManagerUi('confirming') : tManagerUi('confirm_admission')}
            </button>
            <Link href={MANAGER_MEMBERS_NEW_ADMISSION_ROUTES.LIST} className="mgr-btn-ghost mgr-btn-full">{tManagerUi('cancel')}</Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
