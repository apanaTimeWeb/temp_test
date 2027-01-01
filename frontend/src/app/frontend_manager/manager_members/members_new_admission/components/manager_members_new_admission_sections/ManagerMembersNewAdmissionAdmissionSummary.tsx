'use client';
// RESPONSIBILITY: Render the members new admission summary section (keeps fee payable separate from refundable deposit).
import { useTranslations } from 'next-intl';

import { useManagerNewAdmissionFormatting } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionFormatting';
import { parseAdmissionRupeesToMinor } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionMoneyAndPhone';

import { MANAGER_MEMBERS_NEW_ADMISSION_ROUTES } from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission.url_config';
import type { ManagerMembersNewAdmissionAdmissionSummaryProps } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import { CheckCircle, Loader2 } from 'lucide-react';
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
  durationLabel,
}: ManagerMembersNewAdmissionAdmissionSummaryProps) {
  const tManagerUi = useTranslations('manager.manager_new_admission.ui');
  const { formatCurrency } = useManagerNewAdmissionFormatting();
  const balanceMinor = Math.max(0, totalPayableMinor - amountPaidMinor);
  const depositItem = breakdown?.find((b) => b.label.includes('Refundable Security Deposit'));
  const depositMinor = depositItem ? parseAdmissionRupeesToMinor(depositItem.amount) : 0;
  return (
    <aside className="mgr-admission-summary">
      <div className="mgr-card mgr-admission-summary-card">
        <div className="mgr-card-header"><h2 className="mgr-section-title">{tManagerUi('admission_summary')}</h2></div>
        <div className="mgr-card-body">
          <div className="mgr-summary-rows">
            <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('smart_id')}</span><span className="mgr-smartid-chip">{smartIdPreview}</span></div>
            <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('plan_ae2f98')}</span><span className="mgr-summary-value">{plan && plan !== '__MANUAL__' ? plan : 'Manual (No Plan)'}</span></div>
            {durationLabel ? <div className="mgr-summary-row"><span className="mgr-summary-label">Duration</span><span className="mgr-summary-value">{durationLabel}</span></div> : null}
            <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('shift')}</span><span className="mgr-summary-value">{shift || '—'}</span></div>
            <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('seat_b90b32')}</span><span className="mgr-summary-value">{seat || '—'}</span></div>
            <div className="mgr-summary-row"><span className="mgr-summary-label">{tManagerUi('locker')}</span><span className="mgr-summary-value">{locker || '—'}</span></div>
            {pricingAvailable ? <>
              <div className="mgr-summary-divider" />
              {breakdown && breakdown.length > 0 ? (
                <div className="space-y-1.5 py-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">Itemized Invoice</p>
                  {breakdown.map((item) => (
                    <div key={`${item.label}-${item.amount}`} className="flex items-center justify-between text-xs">
                      <span className="text-text-secondary">{item.label}</span>
                      <span className={item.isNegative ? 'mgr-text-warning font-semibold' : 'font-semibold text-primary-text'}>
                        {item.isNegative ? '− ' : ''}{formatCurrency(parseAdmissionRupeesToMinor(item.amount), currency)}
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
              {depositMinor > 0 && (
                <>
                  <div className="mgr-summary-row" data-testid="manager-new-admission-summary-deposit">
                    <span className="mgr-summary-label">{tManagerUi('refundable_deposit_held')}</span>
                    <span className="mgr-summary-value">{formatCurrency(depositMinor, currency)}</span>
                  </div>
                  <div className="mgr-summary-row" data-testid="manager-new-admission-summary-total-collect">
                    <span className="mgr-summary-label font-semibold">{tManagerUi('total_to_collect_today')}</span>
                    <span className="mgr-summary-value font-bold">{formatCurrency(totalPayableMinor + depositMinor, currency)}</span>
                  </div>
                </>
              )}
              <div className="mgr-summary-row"><span className="mgr-summary-label">{depositMinor > 0 ? 'Fee Paid Now' : tManagerUi('paid_now')}</span><span className="mgr-text-success">{formatCurrency(amountPaidMinor, currency)}</span></div>
              {depositMinor > 0 && (
                <div className="mgr-summary-row"><span className="mgr-summary-label font-semibold">Total Collected Today</span><span className="mgr-text-success font-bold">{formatCurrency(amountPaidMinor + depositMinor, currency)}</span></div>
              )}
              {balanceMinor > 0 && (
                <div className="mgr-summary-row">
                  <span className="mgr-summary-label">{tManagerUi('balance_due')}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="mgr-text-danger">{formatCurrency(balanceMinor, currency)}</span>
                    <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-warning-bg text-warning-text border border-warning">
                      Auto Promise
                    </span>
                  </div>
                </div>
              )}
            </> : <p className="mgr-input-hint text-xs text-text-secondary mt-2" role="status">Select plan, shift, and seat to compute admission invoice</p>}
          </div>
          <div className="mgr-summary-actions">
            {/* Cancel uses structured route navigation */}
            {/* BUG-27: Clear button label regardless of validation state; proper disabled state */}
            <button
              type="submit"
              disabled={isSubmitting}
              title={!canSubmit ? 'Click to validate required fields (Name, Phone, Gender, Shift, Seat, Plan, Amount)' : undefined}
              aria-label={isSubmitting ? 'Confirming Admission' : 'Confirm Admission'}
              className={`mgr-btn-primary mgr-btn-full min-h-11 flex items-center justify-center gap-2${isSubmitting ? ' cursor-not-allowed opacity-50' : ''}`}
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" /> : <CheckCircle size={18} strokeWidth={2} />}
              {isSubmitting ? tManagerUi('confirming') : tManagerUi('confirm_admission')}
            </button>
            <Link href={MANAGER_MEMBERS_NEW_ADMISSION_ROUTES.LIST} className="mgr-btn-ghost mgr-btn-full min-h-11 flex items-center justify-center">{tManagerUi('cancel')}</Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
